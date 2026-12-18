import React from 'react';
import {
  ArrowRight,
  Database,
  Download,
  FileCheck2,
  Folder,
  HardDrive,
  Plus,
} from 'lucide-react';
import type { BucketRecord, FileRecord, FolderRecord } from '../types/storage';
import {
  computeDashboardMetrics,
  formatBytes,
  formatDateIndonesia,
} from '../utils/storageUtils';
import { FileTypeIcon } from './FileTypeIcon';

interface DashboardViewProps {
  buckets: BucketRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
  isLoading: boolean;
  isSeedingBuckets: boolean;
  onSelectBucket: (bucketId: string) => void;
  onNavigateToLocation: (bucketId: string, folderId: string | null) => void;
  onSeedStandardBuckets: () => void;
  onOpenCreateBucket: () => void;
}

const FORMAT_BAR_COLORS: Record<'pdf' | 'docx' | 'xlsx' | 'jpg' | 'video', string> = {
  pdf: 'bg-red-500',
  docx: 'bg-blue-600',
  xlsx: 'bg-emerald-600',
  jpg: 'bg-amber-500',
  video: 'bg-purple-600',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  buckets,
  folders,
  files,
  isLoading,
  isSeedingBuckets,
  onSelectBucket,
  onNavigateToLocation,
  onSeedStandardBuckets,
  onOpenCreateBucket,
}) => {
  const metrics = React.useMemo(
    () => computeDashboardMetrics(buckets, folders, files),
    [buckets, folders, files]
  );

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Memuat ringkasan dashboard">
        <div className="space-y-2">
          <div className="h-7 w-72 rounded-lg bg-slate-200 animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded bg-slate-200 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl border border-slate-200 bg-white p-5 animate-pulse"
            />
          ))}
        </div>
        <div className="h-56 rounded-xl border border-slate-200 bg-white p-5 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Singkat Dashboard */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Dashboard Penyimpanan Cloud
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ringkasan penyimpanan dokumen akademik berbasis Cloud Bucket Storage
        </p>
      </div>

      {/* 4 Kartu Statistik (KPI) Sejajar */}
      <section aria-label="Ringkasan statistik penyimpanan">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">Total Bucket</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Database className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {metrics.totalBuckets}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">Total Folder</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <Folder className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {metrics.totalFolders}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">Total File</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {metrics.totalFiles}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Total Penyimpanan Terpakai
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <HardDrive className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatBytes(metrics.totalBytes)}
            </p>
          </div>
        </div>
      </section>

      {/* Daftar Bucket Penyimpanan */}
      <section aria-labelledby="dashboard-buckets-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h3
            id="dashboard-buckets-heading"
            className="text-base font-bold text-slate-900"
          >
            Daftar Bucket Penyimpanan
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {metrics.totalBuckets} bucket tersedia
          </span>
        </div>

        {metrics.bucketSummaries.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
            <div className="mx-auto max-w-lg">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Database className="h-6 w-6" aria-hidden="true" />
              </div>
              <h4 className="mt-4 text-base font-bold text-slate-900">
                Belum ada bucket penyimpanan
              </h4>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Buat 5 bucket standar akademik secara otomatis atau buat bucket baru untuk mulai menyimpan dokumen.
              </p>
              <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onSeedStandardBuckets}
                  disabled={isSeedingBuckets}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap"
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {metrics.bucketSummaries.map(({ bucket, folderCount, fileCount, totalBytes }) => (
              <button
                key={bucket.id}
                type="button"
                onClick={() => onSelectBucket(bucket.id)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/30 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <div className="w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <Database className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <span className="truncate font-mono text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
                        {bucket.name}
                      </span>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700 mt-1"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-600 line-clamp-2 min-h-[2rem]">
                    {bucket.description || 'Penyimpanan dokumen akademik institusi'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                  <span>{folderCount} folder</span>
                  <span aria-hidden="true">·</span>
                  <span>{fileCount} file</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-medium text-slate-800">
                    {formatBytes(totalBytes)}
                  </span>
                </div>
              </button>
            ))}

            {/* Kartu Aksi Cepat: + Buat Bucket Baru */}
            <button
              type="button"
              onClick={onOpenCreateBucket}
              className="group flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-5 min-h-[148px] text-center transition-colors hover:border-emerald-500 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 transition-colors group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-700">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold text-slate-800 group-hover:text-emerald-800">
                + Buat Bucket Baru
              </span>
              <span className="text-xs text-slate-500">
                Tambah penyimpanan objek baru
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Bagian Bawah 2 Kolom Ringkas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Kiri: Distribusi Format File */}
        <section
          aria-labelledby="dashboard-format-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h3
              id="dashboard-format-heading"
              className="text-sm font-bold text-slate-900"
            >
              Distribusi Format File
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {metrics.totalFiles} total file
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {metrics.formatDistribution.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{item.label}</span>
                  <span className="text-slate-600 font-mono tabular-nums">
                    {item.count} file ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      FORMAT_BAR_COLORS[item.category]
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Kanan: File Terbaru Diunggah */}
        <section
          aria-labelledby="dashboard-recent-heading"
          className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
            <h3
              id="dashboard-recent-heading"
              className="text-sm font-bold text-slate-900"
            >
              File Terbaru Diunggah
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              Maksimal 5 terbaru
            </span>
          </div>

          {metrics.recentFiles.length === 0 ? (
            <div className="flex-1 flex items-center justify-center px-5 py-10 text-center">
              <p className="text-sm text-slate-500">
                Belum ada file yang diunggah di bucket mana pun.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {metrics.recentFiles.map(({ file, bucketName }) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 transition-colors"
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
                          onClick={() =>
                            onNavigateToLocation(file.bucket_id, file.folder_id)
                          }
                          className="font-mono text-emerald-700 hover:underline text-left"
                        >
                          {bucketName}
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

                  <a
                    href={file.public_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={file.name}
                    aria-label={`Buka atau unduh ${file.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Buka / Unduh</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
