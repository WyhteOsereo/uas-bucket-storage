import React from 'react';
import { Database, HardDrive, LayoutGrid, Plus, X } from 'lucide-react';
import type { BucketRecord, FileRecord } from '../types/storage';
import { formatBytes } from '../utils/storageUtils';

interface SidebarProps {
  buckets: BucketRecord[];
  files: FileRecord[];
  activeView: 'dashboard' | 'bucket';
  activeBucketId: string | null;
  isLoading: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectDashboard: () => void;
  onSelectBucket: (bucketId: string) => void;
  onOpenCreateBucket: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  buckets,
  files,
  activeView,
  activeBucketId,
  isLoading,
  isOpenMobile,
  onCloseMobile,
  onSelectDashboard,
  onSelectBucket,
  onOpenCreateBucket,
}) => {
  const fileCountByBucket = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const file of files) {
      counts.set(file.bucket_id, (counts.get(file.bucket_id) ?? 0) + 1);
    }
    return counts;
  }, [files]);

  const totalBytes = React.useMemo(
    () => files.reduce((acc, file) => acc + (Number(file.size_bytes) || 0), 0),
    [files]
  );

  const sidebarBody = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Header Judul Aplikasi */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight text-slate-900 truncate">
              Bucket Storage
            </h1>
            <p className="text-xs text-slate-500 truncate">Penyimpanan Objek Kampus</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu samping"
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Tombol Hijau Penuh: Buat bucket */}
      <div className="p-4 border-b border-slate-100">
        <button
          type="button"
          onClick={() => {
            onOpenCreateBucket();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Buat bucket</span>
        </button>
      </div>

      {/* Navigasi Utama: Dashboard & Daftar Semua Bucket */}
      <nav aria-label="Navigasi penyimpanan" className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectDashboard();
            onCloseMobile();
          }}
          aria-current={activeView === 'dashboard' ? 'page' : undefined}
          className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 mb-2 ${
            activeView === 'dashboard'
              ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 font-semibold'
              : 'text-slate-700 hover:bg-slate-50 border border-transparent font-medium'
          }`}
        >
          <LayoutGrid
            className={`h-4 w-4 shrink-0 ${
              activeView === 'dashboard' ? 'text-emerald-700' : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <span>Dashboard</span>
        </button>

        <div className="px-2 pb-1.5 text-xs font-medium text-slate-500">
          Daftar Bucket ({buckets.length})
        </div>

        {isLoading ? (
          <div className="space-y-2 px-1" aria-label="Memuat daftar bucket">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-11 rounded-lg bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        ) : buckets.length === 0 ? (
          <p className="px-2 py-4 text-xs text-slate-500 leading-relaxed">
            Belum ada bucket tersedia. Buat bucket baru atau gunakan 5 bucket standar akademik.
          </p>
        ) : (
          buckets.map((bucket) => {
            const isActive = activeView === 'bucket' && bucket.id === activeBucketId;
            const count = fileCountByBucket.get(bucket.id) ?? 0;

            return (
              <button
                key={bucket.id}
                type="button"
                onClick={() => {
                  onSelectBucket(bucket.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Database
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-mono">{bucket.name}</span>
                </span>
                <span
                  className={`shrink-0 text-xs font-mono tabular-nums ${
                    isActive ? 'text-emerald-800' : 'text-slate-500'
                  }`}
                >
                  {count} file
                </span>
              </button>
            );
          })
        )}
      </nav>

      {/* Ringkasan Total Terpakai & Footer di Paling Bawah */}
      <div className="border-t border-slate-200 bg-slate-50/80 px-4 py-3.5 space-y-1.5">
        <p className="text-xs text-slate-600 font-medium tabular-nums">
          Total terpakai: <span className="font-mono text-slate-900">{formatBytes(totalBytes)}</span> di{' '}
          <span className="font-mono text-slate-900">{buckets.length}</span> bucket
        </p>
        <p className="text-[11px] text-slate-400">
          UAS Cloud Computing · Rasya Aqila Mahendra (241011701354)
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-80 shrink-0 h-full">{sidebarBody}</aside>

      {/* Mobile drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-80 max-w-[88vw] h-full shadow-xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
