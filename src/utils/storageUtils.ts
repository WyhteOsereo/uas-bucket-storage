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

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.xlsx',
  '.jpg',
  '.jpeg',
  '.mp4',
  '.webm',
  '.mov',
] as const;

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'video/mp4',
  'video/webm',
  'video/quicktime',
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

export function validateAndNormalizeRenamedFileName(
  rawName: string,
  originalFileName: string
): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama file wajib diisi.',
    };
  }

  if (/[/\\]/.test(trimmed) || trimmed === '.' || trimmed === '..') {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama file tidak boleh mengandung karakter "/" atau "\\".',
    };
  }

  const originalExt = getFileExtension(originalFileName);
  let normalized = trimmed;

  if (originalExt) {
    if (trimmed.toLowerCase().endsWith(originalExt)) {
      const basePart = trimmed.slice(0, trimmed.length - originalExt.length).trim();
      if (!basePart) {
        return {
          valid: false,
          normalized: trimmed,
          error: 'Nama file wajib diisi sebelum ekstensi.',
        };
      }
    } else {
      normalized = `${trimmed}${originalExt}`;
    }
  }

  if (normalized.length > 200) {
    return {
      valid: false,
      normalized,
      error: 'Nama file maksimal 200 karakter.',
    };
  }

  return { valid: true, normalized };
}

export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0) return '';
  return fileName.slice(lastDot).toLowerCase();
}

export function inferMimeType(fileName: string, providedType?: string): string {
  if (providedType && providedType.trim() !== '') {
    return providedType;
  }
  const ext = getFileExtension(fileName);
  switch (ext) {
    case '.pdf':
      return 'application/pdf';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.mp4':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.mov':
      return 'video/quicktime';
    default:
      return 'application/octet-stream';
  }
}

export function validateAllowedFile(file: {
  name: string;
  type?: string;
  size?: number;
}): {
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
      error: `Format file "${file.name}" tidak didukung. Hanya menerima PDF (.pdf), DOCX (.docx), XLSX (.xlsx), JPG (.jpg / .jpeg), MP4 (.mp4), WEBM (.webm), dan MOV (.mov).`,
    };
  }

  if (typeof file.size === 'number' && file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      ext,
      error: `Ukuran file "${file.name}" (${formatBytes(file.size)}) melebihi batas maksimal 50 MB per file.`,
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

export type FileCategory = 'pdf' | 'docx' | 'xlsx' | 'jpg' | 'video' | 'other';

export function getFileCategory(fileName: string, mimeType = ''): FileCategory {
  const ext = getFileExtension(fileName);
  const normalizedMime = mimeType.toLowerCase();
  if (ext === '.pdf' || normalizedMime === 'application/pdf') return 'pdf';
  if (
    ext === '.docx' ||
    normalizedMime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (
    ext === '.xlsx' ||
    normalizedMime ===
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    return 'xlsx';
  }
  if (ext === '.jpg' || ext === '.jpeg' || normalizedMime === 'image/jpeg') return 'jpg';
  if (
    ext === '.mp4' ||
    ext === '.webm' ||
    ext === '.mov' ||
    normalizedMime === 'video/mp4' ||
    normalizedMime === 'video/webm' ||
    normalizedMime === 'video/quicktime' ||
    normalizedMime.startsWith('video/')
  ) {
    return 'video';
  }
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

export interface BucketDashboardSummary {
  bucket: BucketRecord;
  folderCount: number;
  fileCount: number;
  totalBytes: number;
}

export interface FileFormatStat {
  category: 'pdf' | 'docx' | 'xlsx' | 'jpg' | 'video';
  label: string;
  count: number;
  percentage: number;
}

export interface DashboardMetrics {
  totalBuckets: number;
  totalFolders: number;
  totalFiles: number;
  totalBytes: number;
  bucketSummaries: BucketDashboardSummary[];
  formatDistribution: FileFormatStat[];
  recentFiles: SearchFileResult[];
}

export function computeDashboardMetrics(
  buckets: BucketRecord[],
  folders: FolderRecord[],
  files: FileRecord[]
): DashboardMetrics {
  const folderCountByBucket = new Map<string, number>();
  for (const folder of folders) {
    folderCountByBucket.set(
      folder.bucket_id,
      (folderCountByBucket.get(folder.bucket_id) ?? 0) + 1
    );
  }

  const fileCountByBucket = new Map<string, number>();
  const bytesByBucket = new Map<string, number>();
  const formatCounts: Record<'pdf' | 'docx' | 'xlsx' | 'jpg' | 'video', number> = {
    pdf: 0,
    docx: 0,
    xlsx: 0,
    jpg: 0,
    video: 0,
  };

  let totalBytes = 0;

  for (const file of files) {
    const size = Number(file.size_bytes) || 0;
    totalBytes += size;
    fileCountByBucket.set(
      file.bucket_id,
      (fileCountByBucket.get(file.bucket_id) ?? 0) + 1
    );
    bytesByBucket.set(
      file.bucket_id,
      (bytesByBucket.get(file.bucket_id) ?? 0) + size
    );

    const category = getFileCategory(file.name, file.mime_type);
    if (
      category === 'pdf' ||
      category === 'docx' ||
      category === 'xlsx' ||
      category === 'jpg' ||
      category === 'video'
    ) {
      formatCounts[category] += 1;
    }
  }

  const bucketSummaries: BucketDashboardSummary[] = buckets.map((bucket) => ({
    bucket,
    folderCount: folderCountByBucket.get(bucket.id) ?? 0,
    fileCount: fileCountByBucket.get(bucket.id) ?? 0,
    totalBytes: bytesByBucket.get(bucket.id) ?? 0,
  }));

  const totalFiles = files.length;
  const formatDistribution: FileFormatStat[] = [
    {
      category: 'pdf',
      label: 'PDF',
      count: formatCounts.pdf,
      percentage: totalFiles > 0 ? Math.round((formatCounts.pdf / totalFiles) * 100) : 0,
    },
    {
      category: 'docx',
      label: 'DOCX',
      count: formatCounts.docx,
      percentage: totalFiles > 0 ? Math.round((formatCounts.docx / totalFiles) * 100) : 0,
    },
    {
      category: 'xlsx',
      label: 'XLSX',
      count: formatCounts.xlsx,
      percentage: totalFiles > 0 ? Math.round((formatCounts.xlsx / totalFiles) * 100) : 0,
    },
    {
      category: 'jpg',
      label: 'JPG',
      count: formatCounts.jpg,
      percentage: totalFiles > 0 ? Math.round((formatCounts.jpg / totalFiles) * 100) : 0,
    },
    {
      category: 'video',
      label: 'VIDEO',
      count: formatCounts.video,
      percentage: totalFiles > 0 ? Math.round((formatCounts.video / totalFiles) * 100) : 0,
    },
  ];

  const bucketMap = new Map(buckets.map((b) => [b.id, b]));
  const sortedFiles = [...files].sort((a, b) => {
    const timeA = Date.parse(a.created_at) || 0;
    const timeB = Date.parse(b.created_at) || 0;
    return timeB - timeA;
  });

  const recentFiles: SearchFileResult[] = sortedFiles.slice(0, 5).map((file) => {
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

  return {
    totalBuckets: buckets.length,
    totalFolders: folders.length,
    totalFiles,
    totalBytes,
    bucketSummaries,
    formatDistribution,
    recentFiles,
  };
}


