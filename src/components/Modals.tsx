import React from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import type { BucketRecord, FileRecord, FolderRecord } from '../types/storage';
import {
  getFileExtension,
  validateAndNormalizeRenamedFileName,
  validateBucketName,
  validateFolderName,
} from '../utils/storageUtils';

interface CreateBucketModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (name: string, description: string) => Promise<void>;
}

export const CreateBucketModal: React.FC<CreateBucketModalProps> = ({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateBucketName(name);
    if (!check.valid) {
      setError(check.error ?? 'Nama bucket tidak valid.');
      return;
    }
    setError(null);
    try {
      await onSubmit(check.normalized, description);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat bucket.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-bucket-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="create-bucket-title" className="text-base font-bold text-slate-900">
            Buat Bucket Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal buat bucket"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="bucket-name-input"
              className="block text-sm font-medium text-slate-700"
            >
              Nama bucket
            </label>
            <input
              id="bucket-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="contoh: bucket-laboratorium"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Gunakan 3–63 karakter: huruf kecil (a-z), angka (0-9), dan tanda hubung (-).
            </p>
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="bucket-desc-input"
              className="block text-sm font-medium text-slate-700"
            >
              Deskripsi <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="bucket-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Penyimpanan modul praktikum mahasiswa"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Simpan bucket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CreateFolderModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  locationLabel: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  isOpen,
  isSubmitting,
  locationLabel,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setName('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFolderName(name);
    if (!check.valid) {
      setError(check.error ?? 'Nama folder tidak valid.');
      return;
    }
    setError(null);
    try {
      await onSubmit(check.normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat folder.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="create-folder-title" className="text-base font-bold text-slate-900">
            Buat Folder Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal folder baru"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-500">
            Lokasi: <span className="font-mono font-medium text-slate-800">{locationLabel}</span>
          </div>

          <div>
            <label
              htmlFor="folder-name-input"
              className="block text-sm font-medium text-slate-700"
            >
              Nama folder
            </label>
            <input
              id="folder-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="contoh: Data_Mahasiswa"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Buat folder</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DeleteBucketModalProps {
  bucket: BucketRecord | null;
  fileCount: number;
  folderCount: number;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteBucketModal: React.FC<DeleteBucketModalProps> = ({
  bucket,
  fileCount,
  folderCount,
  isDeleting,
  onClose,
  onConfirm,
}) => {
  if (!bucket) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-bucket-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="delete-bucket-title" className="text-base font-bold text-slate-900">
              Hapus bucket &ldquo;{bucket.name}&rdquo;?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Tindakan ini akan menghapus bucket beserta{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {folderCount} folder
              </span>{' '}
              dan{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {fileCount} file
              </span>{' '}
              terkait di Supabase Storage secara permanen.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Ya, hapus bucket</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteFileModalProps {
  file: FileRecord | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteFileModal: React.FC<DeleteFileModalProps> = ({
  file,
  isDeleting,
  onClose,
  onConfirm,
}) => {
  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-file-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="delete-file-title" className="text-base font-bold text-slate-900">
              Hapus file?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 break-words">
              File <span className="font-semibold text-slate-900">{file.name}</span> akan dihapus dari storage dan tidak dapat dikembalikan.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Hapus file</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteFolderModalProps {
  folder: FolderRecord | null;
  subfolderCount: number;
  fileCount: number;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteFolderModal: React.FC<DeleteFolderModalProps> = ({
  folder,
  subfolderCount,
  fileCount,
  isDeleting,
  onClose,
  onConfirm,
}) => {
  if (!folder) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-folder-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="delete-folder-title" className="text-base font-bold text-slate-900">
              Hapus folder &ldquo;{folder.name}&rdquo;?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Tindakan ini akan menghapus folder beserta{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {subfolderCount} subfolder
              </span>{' '}
              dan{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {fileCount} file
              </span>{' '}
              di dalamnya dari database dan storage secara permanen.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Ya, hapus folder</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface EditBucketModalProps {
  bucket: BucketRecord | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (bucketId: string, name: string, description: string) => Promise<void>;
}

export const EditBucketModal: React.FC<EditBucketModalProps> = ({
  bucket,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (bucket) {
      setName(bucket.name);
      setDescription(bucket.description ?? '');
      setError(null);
    }
  }, [bucket]);

  if (!bucket) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateBucketName(name);
    if (!check.valid) {
      setError(check.error ?? 'Nama bucket tidak valid.');
      return;
    }
    setError(null);
    try {
      await onSubmit(bucket.id, check.normalized, description);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui bucket.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-bucket-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="edit-bucket-title" className="text-base font-bold text-slate-900">
            Edit Bucket
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal edit bucket"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="edit-bucket-name-input"
              className="block text-sm font-medium text-slate-700"
            >
              Nama bucket
            </label>
            <input
              id="edit-bucket-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="contoh: bucket-laboratorium"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Gunakan 3–63 karakter: huruf kecil (a-z), angka (0-9), dan tanda hubung (-).
            </p>
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-bucket-desc-input"
              className="block text-sm font-medium text-slate-700"
            >
              Deskripsi <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="edit-bucket-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Penyimpanan modul praktikum mahasiswa"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Simpan perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RenameFolderModalProps {
  folder: FolderRecord | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (folder: FolderRecord, newName: string) => Promise<void>;
}

export const RenameFolderModal: React.FC<RenameFolderModalProps> = ({
  folder,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (folder) {
      setName(folder.name);
      setError(null);
    }
  }, [folder]);

  if (!folder) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFolderName(name);
    if (!check.valid) {
      setError(check.error ?? 'Nama folder tidak valid.');
      return;
    }
    if (check.normalized === folder.name) {
      onClose();
      return;
    }
    setError(null);
    try {
      await onSubmit(folder, check.normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah nama folder.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-folder-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="rename-folder-title" className="text-base font-bold text-slate-900">
            Ubah Nama Folder
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal ubah nama folder"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="rename-folder-input"
              className="block text-sm font-medium text-slate-700"
            >
              Nama folder baru
            </label>
            <input
              id="rename-folder-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="contoh: Data_Mahasiswa"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Simpan nama</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RenameFileModalProps {
  file: FileRecord | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (file: FileRecord, newName: string) => Promise<void>;
}

export const RenameFileModal: React.FC<RenameFileModalProps> = ({
  file,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (file) {
      setName(file.name);
      setError(null);
    }
  }, [file]);

  if (!file) return null;

  const originalExt = getFileExtension(file.name);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAndNormalizeRenamedFileName(name, file.name);
    if (!check.valid) {
      setError(check.error ?? 'Nama file tidak valid.');
      return;
    }
    if (check.normalized === file.name) {
      onClose();
      return;
    }
    setError(null);
    try {
      await onSubmit(file, check.normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah nama file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-file-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="rename-file-title" className="text-base font-bold text-slate-900">
            Ubah Nama File
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal ubah nama file"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="rename-file-input"
              className="block text-sm font-medium text-slate-700"
            >
              Nama file baru
            </label>
            <input
              id="rename-file-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder={file.name}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            {originalExt && (
              <p className="mt-1.5 text-xs text-slate-500">
                Ekstensi asli <span className="font-mono font-medium text-slate-700">{originalExt}</span> akan dipertahankan otomatis jika tidak ditulis.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Simpan nama</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
