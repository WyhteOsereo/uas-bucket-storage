import type {
  BucketRecord,
  FileRecord,
  FolderRecord,
  SearchFileResult,
  StandardBucketSpec,
} from '../types/storage';

export const STANDARD_ACADEMIC_BUCKETS: StandardBucketSpec[] = [
  { name: 'bucket-akademik', description: 'Penyimpanan data mahasiswa' },
  { name: 'bucket-dosen', description: 'Penyimpanan data dosen' },
  { name: 'bucket-materi', description: 'Penyimpanan materi perkuliahan' },
  { name: 'bucket-administrasi', description: 'Dokumen administrasi' },
  { name: 'bucket-arsip', description: 'Penyimpanan arsip akademik' },
];

export const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.jpg', '.jpeg'] as const;

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
]);

export function validateBucketName(rawName: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama bucket wajib diisi.',
    };
  }

  if (trimmed.length < 3 || trimmed.length > 63) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama bucket harus terdiri dari 3 hingga 63 karakter.',
    };
  }

  if (!/^[a-z0-9-]+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama bucket hanya boleh berisi huruf kecil (a-z), angka (0-9), dan tanda hubung (-).',
    };
  }

  if (trimmed.startsWith('-') || trimmed.endsWith('-')) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama bucket tidak boleh diawali atau diakhiri dengan tanda hubung (-).',
    };
  }

  return { valid: true, normalized: trimmed };
}

export function validateFolderName(rawName: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama folder wajib diisi.',
    };
  }

  if (trimmed.length > 100) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama folder maksimal 100 karakter.',
    };
  }

  if (/[/\\]/.test(trimmed) || trimmed === '.' || trimmed === '..') {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama folder tidak boleh mengandung karakter "/" atau "\\".',
    };
  }

  return { valid: true, normalized: trimmed };
}

export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0) return '';
  return fileName.slice(lastDot).toLowerCase();
}

export function validateAllowedFile(file: { name: string; type?: string }): {
  valid: boolean;
  ext: string;
  error?: string;
} {
  const ext = getFileExtension(file.name);
  const isAllowedExt = (ALLOWED_EXTENSIONS as readonly string[]).includes(ext);

  if (!isAllowedExt) {
    return {
      valid: false,
      ext,
      error: `Format file "${file.name}" tidak didukung. Hanya menerima PDF (.pdf), DOCX (.docx), XLSX (.xlsx), dan JPG (.jpg / .jpeg).`,
    };
  }

  return { valid: true, ext };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    const formatted = kb >= 100 ? kb.toFixed(0) : kb.toFixed(1).replace(/\.0$/, '');
    return `${formatted} KB`;
  }
  const mb = kb / 1024;
  const formattedMb = mb >= 100 ? mb.toFixed(0) : mb.toFixed(2).replace(/\.?0+$/, '');
  return `${formattedMb} MB`;
}

export function formatDateIndonesia(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getFolderBreadcrumbs(
  folderId: string | null,
  folders: FolderRecord[]
): FolderRecord[] {
  if (!folderId) return [];
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const trail: FolderRecord[] = [];
  const visited = new Set<string>();

  let currentId: string | null = folderId;
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const folder = byId.get(currentId);
    if (!folder) break;
    trail.unshift(folder);
    currentId = folder.parent_id;
  }
  return trail;
}

export function sanitizeStorageFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/[/\\]+/g, '_')
    .replace(/\s+/g, '_');
}

export function buildStoragePath(params: {
  bucketName: string;
  folderSegments: string[];
  fileName: string;
  timestamp?: number;
}): string {
  const ts = params.timestamp ?? Date.now();
  const safeFile = sanitizeStorageFileName(params.fileName);
  const cleanSegments = params.folderSegments
    .map((s) => s.trim().replace(/^\/+|\/+$/g, ''))
    .filter(Boolean);

  if (cleanSegments.length > 0) {
    return `${params.bucketName}/${cleanSegments.join('/')}/${ts}-${safeFile}`;
  }
  return `${params.bucketName}/${ts}-${safeFile}`;
}

export type FileCategory = 'pdf' | 'docx' | 'xlsx' | 'jpg' | 'other';

export function getFileCategory(fileName: string, mimeType = ''): FileCategory {
  const ext = getFileExtension(fileName);
  if (ext === '.pdf' || mimeType === 'application/pdf') return 'pdf';
  if (
    ext === '.docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (
    ext === '.xlsx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    return 'xlsx';
  }
  if (ext === '.jpg' || ext === '.jpeg' || mimeType === 'image/jpeg') return 'jpg';
  return 'other';
}

export function searchFilesWithLocation(
  query: string,
  files: FileRecord[],
  buckets: BucketRecord[],
  folders: FolderRecord[]
): SearchFileResult[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  const bucketMap = new Map(buckets.map((b) => [b.id, b]));

  return files
    .filter((file) => file.name.toLowerCase().includes(normalizedQuery))
    .map((file) => {
      const bucket = bucketMap.get(file.bucket_id);
      const bucketName = bucket?.name ?? 'bucket-tidak-diketahui';
      const trail = getFolderBreadcrumbs(file.folder_id, folders);
      const folderPath = trail.map((f) => f.name).join(' / ');
      const locationLabel = folderPath ? `${bucketName} / ${folderPath}` : bucketName;

      return {
        file,
        bucketName,
        folderPath,
        locationLabel,
      };
    });
}

export function collectFolderSubtreeLevels(
  rootFolderId: string,
  folders: Pick<FolderRecord, 'id' | 'parent_id'>[]
): string[][] {
  const childrenByParent = new Map<string, string[]>();
  for (const folder of folders) {
    if (folder.parent_id) {
      const list = childrenByParent.get(folder.parent_id) ?? [];
      list.push(folder.id);
      childrenByParent.set(folder.parent_id, list);
    }
  }

  const visited = new Set<string>([rootFolderId]);
  const levels: string[][] = [[rootFolderId]];
  let currentLevel = [rootFolderId];

  while (currentLevel.length > 0) {
    const nextLevel: string[] = [];
    for (const id of currentLevel) {
      const children = childrenByParent.get(id) ?? [];
      for (const childId of children) {
        if (!visited.has(childId)) {
          visited.add(childId);
          nextLevel.push(childId);
        }
      }
    }
    if (nextLevel.length > 0) {
      levels.push(nextLevel);
    }
    currentLevel = nextLevel;
  }

  return levels;
}

export function getFolderDeleteStats(
  rootFolderId: string,
  folders: Pick<FolderRecord, 'id' | 'parent_id'>[],
  files: Pick<FileRecord, 'folder_id'>[]
): { folderIds: string[]; subfolderCount: number; fileCount: number } {
  const levels = collectFolderSubtreeLevels(rootFolderId, folders);
  const folderIds = levels.flat();
  const folderIdSet = new Set(folderIds);
  const fileCount = files.filter(
    (f) => f.folder_id !== null && folderIdSet.has(f.folder_id)
  ).length;

  return {
    folderIds,
    subfolderCount: Math.max(0, folderIds.length - 1),
    fileCount,
  };
}

