import { isSupabaseConfigured, STORAGE_BUCKET_NAME, supabase } from '../lib/supabase';
import type { BucketRecord, FileRecord, FolderRecord } from '../types/storage';
import {
  buildStoragePath,
  collectFolderSubtreeLevels,
  inferMimeType,
  STANDARD_ACADEMIC_BUCKETS,
  validateAllowedFile,
  validateAndNormalizeRenamedFileName,
  validateBucketName,
  validateFolderName,
} from '../utils/storageUtils';

export interface WorkspaceSnapshot {
  buckets: BucketRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
  mode: 'supabase' | 'simulation';
}

const SIM_STORAGE_KEY = 'campus_bucket_storage_sim_v1';

interface SimState {
  buckets: BucketRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function readSimState(): SimState {
  try {
    const raw = localStorage.getItem(SIM_STORAGE_KEY);
    if (!raw) {
      return { buckets: [], folders: [], files: [] };
    }
    const parsed = JSON.parse(raw) as Partial<SimState>;
    return {
      buckets: Array.isArray(parsed.buckets) ? parsed.buckets : [],
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      files: Array.isArray(parsed.files) ? parsed.files : [],
    };
  } catch {
    return { buckets: [], folders: [], files: [] };
  }
}

function writeSimState(state: SimState): void {
  localStorage.setItem(SIM_STORAGE_KEY, JSON.stringify(state));
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    // Keep localStorage lightweight for large files while still giving a valid downloadable URL
    if (file.size > 1_500_000) {
      resolve(URL.createObjectURL(file));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        resolve(URL.createObjectURL(file));
      }
    };
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export async function fetchWorkspaceData(): Promise<WorkspaceSnapshot> {
  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    return {
      buckets: sim.buckets,
      folders: sim.folders,
      files: sim.files,
      mode: 'simulation',
    };
  }

  const [bucketsRes, foldersRes, filesRes] = await Promise.all([
    supabase.from('buckets').select('*').order('created_at', { ascending: true }),
    supabase.from('folders').select('*').order('name', { ascending: true }),
    supabase.from('files').select('*').order('created_at', { ascending: false }),
  ]);

  if (bucketsRes.error) {
    throw new Error(`Gagal memuat daftar bucket: ${bucketsRes.error.message}`);
  }
  if (foldersRes.error) {
    throw new Error(`Gagal memuat daftar folder: ${foldersRes.error.message}`);
  }
  if (filesRes.error) {
    throw new Error(`Gagal memuat daftar file: ${filesRes.error.message}`);
  }

  const files: FileRecord[] = (filesRes.data ?? []).map((row) => ({
    ...row,
    size_bytes: Number(row.size_bytes ?? 0),
  }));

  return {
    buckets: (bucketsRes.data ?? []) as BucketRecord[],
    folders: (foldersRes.data ?? []) as FolderRecord[],
    files,
    mode: 'supabase',
  };
}

export async function createBucket(
  rawName: string,
  rawDescription: string
): Promise<BucketRecord> {
  const check = validateBucketName(rawName);
  if (!check.valid) {
    throw new Error(check.error ?? 'Nama bucket tidak valid.');
  }
  const description = rawDescription.trim() || null;

  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    if (sim.buckets.some((b) => b.name === check.normalized)) {
      throw new Error(`Bucket "${check.normalized}" sudah ada.`);
    }
    const created: BucketRecord = {
      id: createUuid(),
      name: check.normalized,
      description,
      created_at: new Date().toISOString(),
    };
    sim.buckets.push(created);
    writeSimState(sim);
    return created;
  }

  const { data, error } = await supabase
    .from('buckets')
    .insert({ name: check.normalized, description })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Bucket "${check.normalized}" sudah ada.`);
    }
    throw new Error(`Gagal membuat bucket: ${error.message}`);
  }

  return data as BucketRecord;
}

export async function updateBucket(
  bucketId: string,
  rawName: string,
  rawDescription: string
): Promise<BucketRecord> {
  const check = validateBucketName(rawName);
  if (!check.valid) {
    throw new Error(check.error ?? 'Nama bucket tidak valid.');
  }
  const description = rawDescription.trim() || null;

  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    if (sim.buckets.some((b) => b.id !== bucketId && b.name === check.normalized)) {
      throw new Error(`Bucket "${check.normalized}" sudah ada.`);
    }
    const index = sim.buckets.findIndex((b) => b.id === bucketId);
    if (index === -1) {
      throw new Error('Bucket tidak ditemukan.');
    }
    const updated: BucketRecord = {
      ...sim.buckets[index],
      name: check.normalized,
      description,
    };
    sim.buckets[index] = updated;
    writeSimState(sim);
    return updated;
  }

  const { data, error } = await supabase
    .from('buckets')
    .update({ name: check.normalized, description })
    .eq('id', bucketId)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Bucket "${check.normalized}" sudah ada.`);
    }
    throw new Error(`Gagal memperbarui bucket: ${error.message}`);
  }

  return data as BucketRecord;
}

export async function createStandardAcademicBuckets(): Promise<BucketRecord[]> {
  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    const existingNames = new Set(sim.buckets.map((b) => b.name));
    const now = Date.now();
    const created: BucketRecord[] = [];

    STANDARD_ACADEMIC_BUCKETS.forEach((spec, index) => {
      if (!existingNames.has(spec.name)) {
        const record: BucketRecord = {
          id: createUuid(),
          name: spec.name,
          description: spec.description,
          created_at: new Date(now + index * 10).toISOString(),
        };
        sim.buckets.push(record);
        created.push(record);
      }
    });

    writeSimState(sim);
    return created;
  }

  const { data: existingRows, error: existingErr } = await supabase
    .from('buckets')
    .select('name');
  if (existingErr) {
    throw new Error(`Gagal memeriksa bucket yang ada: ${existingErr.message}`);
  }

  const existingNames = new Set((existingRows ?? []).map((r) => r.name));
  const toInsert = STANDARD_ACADEMIC_BUCKETS.filter((b) => !existingNames.has(b.name));

  if (toInsert.length === 0) {
    return [];
  }

  const { data, error } = await supabase.from('buckets').insert(toInsert).select();
  if (error) {
    throw new Error(`Gagal membuat 5 bucket standar akademik: ${error.message}`);
  }

  return (data ?? []) as BucketRecord[];
}

export async function deleteBucket(bucketId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    sim.files = sim.files.filter((f) => f.bucket_id !== bucketId);
    sim.folders = sim.folders.filter((f) => f.bucket_id !== bucketId);
    sim.buckets = sim.buckets.filter((b) => b.id !== bucketId);
    writeSimState(sim);
    return;
  }

  const { data: bucketFiles, error: fetchFilesErr } = await supabase
    .from('files')
    .select('storage_path')
    .eq('bucket_id', bucketId);

  if (fetchFilesErr) {
    throw new Error(`Gagal membaca file di dalam bucket: ${fetchFilesErr.message}`);
  }

  const storagePaths = (bucketFiles ?? [])
    .map((f) => f.storage_path)
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    const { error: removeStorageErr } = await supabase.storage
      .from(STORAGE_BUCKET_NAME)
      .remove(storagePaths);
    if (removeStorageErr) {
      throw new Error(`Gagal menghapus file dari storage: ${removeStorageErr.message}`);
    }
  }

  const { error: delFilesErr } = await supabase
    .from('files')
    .delete()
    .eq('bucket_id', bucketId);
  if (delFilesErr) {
    throw new Error(`Gagal menghapus metadata file: ${delFilesErr.message}`);
  }

  const { error: delFoldersErr } = await supabase
    .from('folders')
    .delete()
    .eq('bucket_id', bucketId);
  if (delFoldersErr) {
    throw new Error(`Gagal menghapus folder bucket: ${delFoldersErr.message}`);
  }

  const { error: delBucketErr } = await supabase
    .from('buckets')
    .delete()
    .eq('id', bucketId);
  if (delBucketErr) {
    throw new Error(`Gagal menghapus bucket: ${delBucketErr.message}`);
  }
}

export async function createFolder(
  bucketId: string,
  parentId: string | null,
  rawName: string
): Promise<FolderRecord> {
  const check = validateFolderName(rawName);
  if (!check.valid) {
    throw new Error(check.error ?? 'Nama folder tidak valid.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    const duplicate = sim.folders.some(
      (f) =>
        f.bucket_id === bucketId &&
        f.parent_id === parentId &&
        f.name.toLowerCase() === check.normalized.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Folder "${check.normalized}" sudah ada di lokasi ini.`);
    }

    const created: FolderRecord = {
      id: createUuid(),
      bucket_id: bucketId,
      parent_id: parentId,
      name: check.normalized,
      created_at: new Date().toISOString(),
    };
    sim.folders.push(created);
    writeSimState(sim);
    return created;
  }

  let dupQuery = supabase
    .from('folders')
    .select('id')
    .eq('bucket_id', bucketId)
    .ilike('name', check.normalized);

  dupQuery = parentId === null ? dupQuery.is('parent_id', null) : dupQuery.eq('parent_id', parentId);

  const { data: existingDup, error: dupErr } = await dupQuery;
  if (dupErr) {
    throw new Error(`Gagal memeriksa nama folder: ${dupErr.message}`);
  }
  if (existingDup && existingDup.length > 0) {
    throw new Error(`Folder "${check.normalized}" sudah ada di lokasi ini.`);
  }

  const { data, error } = await supabase
    .from('folders')
    .insert({
      bucket_id: bucketId,
      parent_id: parentId,
      name: check.normalized,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Gagal membuat folder: ${error.message}`);
  }

  return data as FolderRecord;
}

export async function renameFolder(
  folder: FolderRecord,
  rawName: string
): Promise<FolderRecord> {
  const check = validateFolderName(rawName);
  if (!check.valid) {
    throw new Error(check.error ?? 'Nama folder tidak valid.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    const duplicate = sim.folders.some(
      (f) =>
        f.id !== folder.id &&
        f.bucket_id === folder.bucket_id &&
        f.parent_id === folder.parent_id &&
        f.name.toLowerCase() === check.normalized.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Folder "${check.normalized}" sudah ada di lokasi ini.`);
    }
    const index = sim.folders.findIndex((f) => f.id === folder.id);
    if (index === -1) {
      throw new Error('Folder tidak ditemukan.');
    }
    const updated: FolderRecord = {
      ...sim.folders[index],
      name: check.normalized,
    };
    sim.folders[index] = updated;
    writeSimState(sim);
    return updated;
  }

  let dupQuery = supabase
    .from('folders')
    .select('id')
    .eq('bucket_id', folder.bucket_id)
    .neq('id', folder.id)
    .ilike('name', check.normalized);

  dupQuery =
    folder.parent_id === null
      ? dupQuery.is('parent_id', null)
      : dupQuery.eq('parent_id', folder.parent_id);

  const { data: existingDup, error: dupErr } = await dupQuery;
  if (dupErr) {
    throw new Error(`Gagal memeriksa nama folder: ${dupErr.message}`);
  }
  if (existingDup && existingDup.length > 0) {
    throw new Error(`Folder "${check.normalized}" sudah ada di lokasi ini.`);
  }

  const { data, error } = await supabase
    .from('folders')
    .update({ name: check.normalized })
    .eq('id', folder.id)
    .select()
    .single();

  if (error) {
    throw new Error(`Gagal mengubah nama folder: ${error.message}`);
  }

  return data as FolderRecord;
}

export async function renameFileRecord(
  fileRecord: FileRecord,
  rawName: string
): Promise<FileRecord> {
  const check = validateAndNormalizeRenamedFileName(rawName, fileRecord.name);
  if (!check.valid) {
    throw new Error(check.error ?? 'Nama file tidak valid.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    const index = sim.files.findIndex((f) => f.id === fileRecord.id);
    if (index === -1) {
      throw new Error('File tidak ditemukan.');
    }
    const updated: FileRecord = {
      ...sim.files[index],
      name: check.normalized,
    };
    sim.files[index] = updated;
    writeSimState(sim);
    return updated;
  }

  const { data, error } = await supabase
    .from('files')
    .update({ name: check.normalized })
    .eq('id', fileRecord.id)
    .select()
    .single();

  if (error) {
    throw new Error(`Gagal mengubah nama file: ${error.message}`);
  }

  return {
    ...(data as FileRecord),
    size_bytes: Number(data.size_bytes ?? fileRecord.size_bytes),
  };
}

export async function uploadFileToBucket(params: {
  bucket: BucketRecord;
  folderId: string | null;
  folderSegments: string[];
  file: File;
}): Promise<FileRecord> {
  const { bucket, folderId, folderSegments, file } = params;
  const validation = validateAllowedFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Format file tidak didukung.');
  }

  const storagePath = buildStoragePath({
    bucketName: bucket.name,
    folderSegments,
    fileName: file.name,
  });

  const mimeType = inferMimeType(file.name, file.type);

  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    const publicUrl = await fileToDataUrl(file);
    const created: FileRecord = {
      id: createUuid(),
      bucket_id: bucket.id,
      folder_id: folderId,
      name: file.name,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: file.size,
      public_url: publicUrl,
      created_at: new Date().toISOString(),
    };
    sim.files.unshift(created);
    writeSimState(sim);
    return created;
  }

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET_NAME)
    .upload(storagePath, file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah "${file.name}" ke storage: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage
    .from(STORAGE_BUCKET_NAME)
    .getPublicUrl(storagePath);

  const publicUrl = urlData.publicUrl;

  const { data, error: insertError } = await supabase
    .from('files')
    .insert({
      bucket_id: bucket.id,
      folder_id: folderId,
      name: file.name,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: file.size,
      public_url: publicUrl,
    })
    .select()
    .single();

  if (insertError) {
    // Clean up uploaded object if metadata insert fails
    await supabase.storage.from(STORAGE_BUCKET_NAME).remove([storagePath]);
    throw new Error(`Gagal menyimpan metadata file: ${insertError.message}`);
  }

  return {
    ...(data as FileRecord),
    size_bytes: Number(data.size_bytes ?? file.size),
  };
}

export async function deleteFileRecord(fileRecord: FileRecord): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    sim.files = sim.files.filter((f) => f.id !== fileRecord.id);
    writeSimState(sim);
    return;
  }

  if (fileRecord.storage_path) {
    const { error: storageErr } = await supabase.storage
      .from(STORAGE_BUCKET_NAME)
      .remove([fileRecord.storage_path]);
    if (storageErr) {
      throw new Error(`Gagal menghapus file dari storage: ${storageErr.message}`);
    }
  }

  const { error: dbErr } = await supabase
    .from('files')
    .delete()
    .eq('id', fileRecord.id);

  if (dbErr) {
    throw new Error(`Gagal menghapus data file: ${dbErr.message}`);
  }
}

export async function deleteFolderRecord(folder: FolderRecord): Promise<string[]> {
  if (!isSupabaseConfigured || !supabase) {
    const sim = readSimState();
    const levels = collectFolderSubtreeLevels(folder.id, sim.folders);
    const deletedFolderIds = levels.flat();
    const deletedSet = new Set(deletedFolderIds);

    sim.files = sim.files.filter(
      (f) => f.folder_id === null || !deletedSet.has(f.folder_id)
    );
    sim.folders = sim.folders.filter((f) => !deletedSet.has(f.id));
    writeSimState(sim);
    return deletedFolderIds;
  }

  const { data: bucketFolders, error: fetchFoldersErr } = await supabase
    .from('folders')
    .select('id, parent_id')
    .eq('bucket_id', folder.bucket_id);

  if (fetchFoldersErr) {
    throw new Error(`Gagal membaca struktur folder: ${fetchFoldersErr.message}`);
  }

  const levels = collectFolderSubtreeLevels(
    folder.id,
    (bucketFolders ?? []) as Array<{ id: string; parent_id: string | null }>
  );
  const deletedFolderIds = levels.flat();

  const { data: folderFiles, error: fetchFilesErr } = await supabase
    .from('files')
    .select('storage_path')
    .in('folder_id', deletedFolderIds);

  if (fetchFilesErr) {
    throw new Error(`Gagal membaca file di dalam folder: ${fetchFilesErr.message}`);
  }

  const storagePaths = (folderFiles ?? [])
    .map((f) => f.storage_path)
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    const { error: removeStorageErr } = await supabase.storage
      .from(STORAGE_BUCKET_NAME)
      .remove(storagePaths);
    if (removeStorageErr) {
      throw new Error(`Gagal menghapus file dari storage: ${removeStorageErr.message}`);
    }
  }

  const { error: delFilesErr } = await supabase
    .from('files')
    .delete()
    .in('folder_id', deletedFolderIds);

  if (delFilesErr) {
    throw new Error(`Gagal menghapus metadata file di folder: ${delFilesErr.message}`);
  }

  // Delete deepest subfolders first up to the target folder
  for (let i = levels.length - 1; i >= 0; i -= 1) {
    const levelIds = levels[i];
    if (levelIds.length === 0) continue;
    const { error: delFolderErr } = await supabase
      .from('folders')
      .delete()
      .in('id', levelIds);
    if (delFolderErr) {
      throw new Error(`Gagal menghapus folder: ${delFolderErr.message}`);
    }
  }

  return deletedFolderIds;
}
