export interface BucketRecord {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface FolderRecord {
  id: string;
  bucket_id: string;
  parent_id: string | null;
  name: string;
  created_at: string;
}

export interface FileRecord {
  id: string;
  bucket_id: string;
  folder_id: string | null;
  name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  public_url: string;
  created_at: string;
}

export interface SearchFileResult {
  file: FileRecord;
  bucketName: string;
  folderPath: string;
  locationLabel: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface StandardBucketSpec {
  name: string;
  description: string;
}
