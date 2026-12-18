import React from 'react';
import {
  ChevronRight,
  FolderPlus,
  Menu,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BucketRecord, FolderRecord } from '../types/storage';

interface TopHeaderProps {
  activeView: 'dashboard' | 'bucket';
  activeBucket: BucketRecord | null;
  breadcrumbs: FolderRecord[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectFolder: (folderId: string | null) => void;
  onOpenNewFolder: () => void;
  onOpenEditBucket: () => void;
  onTriggerUpload: () => void;
  onOpenDeleteBucket: () => void;
  onOpenMobileSidebar: () => void;
  isUploading: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeView,
  activeBucket,
  breadcrumbs,
  searchQuery,
  onSearchChange,
  onSelectFolder,
  onOpenNewFolder,
  onOpenEditBucket,
  onTriggerUpload,
  onOpenDeleteBucket,
  onOpenMobileSidebar,
  isUploading,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Kiri: Tombol menu mobile + Breadcrumb bucket & folder aktif */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Buka daftar bucket"
            className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          {activeView === 'dashboard' ? (
            <div className="text-sm font-semibold text-slate-800">
              Dashboard · Ringkasan
            </div>
          ) : activeBucket ? (
            <nav
              aria-label="Breadcrumb lokasi penyimpanan"
              className="flex items-center gap-1 min-w-0 flex-wrap text-sm"
            >
              <button
                type="button"
                onClick={() => onSelectFolder(null)}
                className={`font-mono truncate max-w-[200px] sm:max-w-xs rounded px-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                  breadcrumbs.length === 0
                    ? 'font-semibold text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {activeBucket.name}
              </button>

              {breadcrumbs.map((folder, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={folder.id}>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => onSelectFolder(folder.id)}
                      className={`truncate max-w-[160px] sm:max-w-[220px] rounded px-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        isLast
                          ? 'font-semibold text-slate-900'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {folder.name}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          ) : (
            <div className="text-sm font-medium text-slate-600">
              Pilih atau buat bucket penyimpanan
            </div>
          )}
        </div>

        {/* Kanan: Pencarian & Tombol Aksi */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          {/* Kolom Pencarian */}
          <div className="relative w-full sm:w-60">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama..."
              aria-label="Cari nama file"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Bersihkan pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Tombol Aksi Bucket/Folder/Upload */}
          {activeView === 'bucket' && activeBucket && (
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={onOpenNewFolder}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
              >
                <FolderPlus className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span>Folder baru</span>
              </button>

              <button
                type="button"
                onClick={onOpenEditBucket}
                aria-label={`Edit bucket ${activeBucket.name}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
              >
                <Pencil className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                onClick={onTriggerUpload}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isUploading ? 'Mengunggah...' : 'Unggah file'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenDeleteBucket}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Hapus bucket</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Deskripsi bucket aktif jika ada */}
      {activeView === 'bucket' && activeBucket?.description && !searchQuery.trim() && (
        <p className="mt-2 text-xs text-slate-500 truncate">
          {activeBucket.description}
        </p>
      )}
    </header>
  );
};
