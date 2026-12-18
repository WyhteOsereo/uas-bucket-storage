import React from 'react';
import {
  Database,
  Download,
  Folder,
  FolderOpen,
  Pencil,
  Plus,
  SearchX,
  Trash2,
} from 'lucide-react';
import type {
  BucketRecord,
  FileRecord,
  FolderRecord,
  SearchFileResult,
} from '../types/storage';
import {
  formatBytes,
  formatDateIndonesia,
} from '../utils/storageUtils';
import { FileTypeIcon } from './FileTypeIcon';



interface ContentListProps {
  isLoading: boolean;
  isSeedingBuckets: boolean;
  buckets: BucketRecord[];
  activeBucket: BucketRecord | null;
  currentFolders: FolderRecord[];
  currentFiles: FileRecord[];
  searchQuery: string;
  searchResults: SearchFileResult[];
  onSeedStandardBuckets: () => void;
  onOpenCreateBucket: () => void;
  onEnterFolder: (folderId: string) => void;
  onNavigateToLocation: (bucketId: string, folderId: string | null) => void;
  onRequestRenameFolder: (folder: FolderRecord) => void;
  onRequestRenameFile: (file: FileRecord) => void;
  onRequestDeleteFolder: (folder: FolderRecord) => void;
  onRequestDeleteFile: (file: FileRecord) => void;
  onClearSearch: () => void;
}

export const ContentList: React.FC<ContentListProps> = ({
  isLoading,
  isSeedingBuckets,
  buckets,
  activeBucket,
  currentFolders,
  currentFiles,
  searchQuery,
  searchResults,
  onSeedStandardBuckets,
  onOpenCreateBucket,
  onEnterFolder,
  onNavigateToLocation,
  onRequestRenameFolder,
  onRequestRenameFile,
  onRequestDeleteFolder,
  onRequestDeleteFile,
  onClearSearch,
}) => {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3 text-xs font-medium text-slate-500">
          Memuat isi penyimpanan...
        </div>
        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-slate-100 animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-4 w-44 rounded bg-slate-100 animate-pulse" />
                  <div className="h-3 w-28 rounded bg-slate-100 animate-pulse" />
                </div>
              </div>
              <div className="h-8 w-24 rounded bg-slate-100 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Pencarian real-time di seluruh bucket/folder
  if (searchQuery.trim() !== '') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/60 px-5 py-3">
          <div className="text-sm font-semibold text-slate-800">
            Hasil pencarian untuk &ldquo;{searchQuery.trim()}&rdquo;
            <span className="ml-2 text-xs font-normal text-slate-500 tabular-nums">
              ({searchResults.length} ditemukan)
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSearch}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap"
          >
            Bersihkan pencarian
          </button>
        </div>

        {searchResults.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <SearchX className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-800">
              Tidak ada file yang cocok dengan kata kunci &ldquo;{searchQuery.trim()}&rdquo;.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Periksa ejaan nama file atau coba kata kunci yang lebih singkat.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {searchResults.map(({ file, locationLabel }) => (
              <li
                key={file.id}
                className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileTypeIcon fileName={file.name} mimeType={file.mime_type} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {file.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <button
                        type="button"
                        onClick={() => onNavigateToLocation(file.bucket_id, file.folder_id)}
                        className="font-mono text-emerald-700 hover:underline text-left"
                      >
                        {locationLabel}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatBytes(file.size_bytes)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatDateIndonesia(file.created_at)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end shrink-0 self-end sm:self-center">
                  <a
                    href={file.public_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={file.name}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Buka / Unduh</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onRequestRenameFile(file)}
                    aria-label={`Ubah nama file ${file.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <span>Ubah nama</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteFile(file)}
                    aria-label={`Hapus file ${file.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // Kondisi awal: tabel buckets masih kosong -> Tombol bantu Buat 5 Bucket Standar Akademik
  if (buckets.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
        <div className="mx-auto max-w-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Database className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Belum ada bucket penyimpanan
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Mulai kelola dokumen institusi pendidikan Anda dengan membuat bucket standar akademik secara otomatis atau membuat bucket khusus.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSeedStandardBuckets}
              disabled={isSeedingBuckets}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
            >
              <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isSeedingBuckets
                  ? 'Membuat bucket standar...'
                  : 'Buat 5 Bucket Standar Akademik'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateBucket}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Buat bucket manual</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeBucket) {
    return null;
  }

  const isEmptyFolder = currentFolders.length === 0 && currentFiles.length === 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-5 py-3">
        <span className="text-xs font-semibold text-slate-600">
          Isi Penyimpanan
        </span>
        <span className="text-xs text-slate-500 tabular-nums">
          {currentFolders.length} folder · {currentFiles.length} file
        </span>
      </div>

      {isEmptyFolder ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FolderOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-700">
            Folder ini kosong. Unggah file atau buat folder baru.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {/* Daftar Folder */}
          {currentFolders.map((folder) => (
            <li
              key={folder.id}
              className="flex flex-col gap-3 px-5 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <button
                type="button"
                onClick={() => onEnterFolder(folder.id)}
                className="flex flex-1 items-center gap-3 min-w-0 text-left rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
                  <Folder className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {folder.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Folder · {formatDateIndonesia(folder.created_at)}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 flex-wrap justify-end shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => onEnterFolder(folder.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                >
                  <span>Buka folder</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestRenameFolder(folder)}
                  aria-label={`Ubah nama folder ${folder.name}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>Ubah nama</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeleteFolder(folder)}
                  aria-label={`Hapus folder ${folder.name}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              </div>
            </li>
          ))}

          {/* Daftar File */}
          {currentFiles.map((file) => (
            <li
              key={file.id}
              className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileTypeIcon fileName={file.name} mimeType={file.mime_type} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {file.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      {formatBytes(file.size_bytes)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatDateIndonesia(file.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-end shrink-0 self-end sm:self-center">
                <a
                  href={file.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={file.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Buka / Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => onRequestRenameFile(file)}
                  aria-label={`Ubah nama file ${file.name}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>Ubah nama</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeleteFile(file)}
                  aria-label={`Hapus file ${file.name}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
