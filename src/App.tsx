import React from 'react';
import { ContentList } from './components/ContentList';
import { DashboardView } from './components/DashboardView';
import { DropUploadArea } from './components/DropUploadArea';
import {
  CreateBucketModal,
  CreateFolderModal,
  DeleteBucketModal,
  DeleteFileModal,
  DeleteFolderModal,
  EditBucketModal,
  RenameFileModal,
  RenameFolderModal,
} from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { TopHeader } from './components/TopHeader';
import {
  createBucket,
  createFolder,
  createStandardAcademicBuckets,
  deleteBucket,
  deleteFileRecord,
  deleteFolderRecord,
  fetchWorkspaceData,
  renameFileRecord,
  renameFolder,
  updateBucket,
  uploadFileToBucket,
} from './services/storageService';
import type {
  BucketRecord,
  FileRecord,
  FolderRecord,
  ToastItem,
} from './types/storage';
import {
  getFolderBreadcrumbs,
  getFolderDeleteStats,
  searchFilesWithLocation,
  validateAllowedFile,
} from './utils/storageUtils';

export default function App() {
  const [buckets, setBuckets] = React.useState<BucketRecord[]>([]);
  const [folders, setFolders] = React.useState<FolderRecord[]>([]);
  const [files, setFiles] = React.useState<FileRecord[]>([]);
  const [activeView, setActiveView] = React.useState<'dashboard' | 'bucket'>('dashboard');
  const [activeBucketId, setActiveBucketId] = React.useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');

  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [isSeedingBuckets, setIsSeedingBuckets] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isCreatingBucket, setIsCreatingBucket] = React.useState(false);
  const [isUpdatingBucket, setIsUpdatingBucket] = React.useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = React.useState(false);
  const [isRenamingFolder, setIsRenamingFolder] = React.useState(false);
  const [isRenamingFile, setIsRenamingFile] = React.useState(false);
  const [isDeletingBucket, setIsDeletingBucket] = React.useState(false);
  const [isDeletingFolder, setIsDeletingFolder] = React.useState(false);
  const [isDeletingFile, setIsDeletingFile] = React.useState(false);

  const [isCreateBucketOpen, setIsCreateBucketOpen] = React.useState(false);
  const [isEditBucketOpen, setIsEditBucketOpen] = React.useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = React.useState(false);
  const [isDeleteBucketOpen, setIsDeleteBucketOpen] = React.useState(false);
  const [folderPendingRename, setFolderPendingRename] = React.useState<FolderRecord | null>(null);
  const [filePendingRename, setFilePendingRename] = React.useState<FileRecord | null>(null);
  const [folderPendingDelete, setFolderPendingDelete] = React.useState<FolderRecord | null>(null);
  const [filePendingDelete, setFilePendingDelete] = React.useState<FileRecord | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = React.useState(false);

  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const pushToast = React.useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadWorkspace = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const snapshot = await fetchWorkspaceData();
      setBuckets(snapshot.buckets);
      setFolders(snapshot.folders);
      setFiles(snapshot.files);
      setActiveBucketId((prev) => {
        if (prev && snapshot.buckets.some((b) => b.id === prev)) {
          return prev;
        }
        return snapshot.buckets[0]?.id ?? null;
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat data penyimpanan.';
      setLoadError(message);
      pushToast('error', message);
    } finally {
      setIsLoading(false);
    }
  }, [pushToast]);

  React.useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const activeBucket = React.useMemo(
    () => buckets.find((b) => b.id === activeBucketId) ?? null,
    [buckets, activeBucketId]
  );

  const bucketFolders = React.useMemo(
    () => folders.filter((f) => f.bucket_id === activeBucketId),
    [folders, activeBucketId]
  );

  const breadcrumbs = React.useMemo(
    () => getFolderBreadcrumbs(activeFolderId, bucketFolders),
    [activeFolderId, bucketFolders]
  );

  const currentFolders = React.useMemo(
    () =>
      bucketFolders
        .filter((f) => f.parent_id === activeFolderId)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [bucketFolders, activeFolderId]
  );

  const currentFiles = React.useMemo(
    () =>
      files.filter(
        (f) => f.bucket_id === activeBucketId && f.folder_id === activeFolderId
      ),
    [files, activeBucketId, activeFolderId]
  );

  const searchResults = React.useMemo(
    () => searchFilesWithLocation(searchQuery, files, buckets, folders),
    [searchQuery, files, buckets, folders]
  );

  const targetPathLabel = React.useMemo(() => {
    if (!activeBucket) return '';
    if (breadcrumbs.length === 0) return activeBucket.name;
    return `${activeBucket.name}/${breadcrumbs.map((f) => f.name).join('/')}`;
  }, [activeBucket, breadcrumbs]);

  const activeBucketFileCount = React.useMemo(
    () => files.filter((f) => f.bucket_id === activeBucketId).length,
    [files, activeBucketId]
  );

  const activeBucketFolderCount = React.useMemo(
    () => folders.filter((f) => f.bucket_id === activeBucketId).length,
    [folders, activeBucketId]
  );

  const handleSelectDashboard = () => {
    setActiveView('dashboard');
    setSearchQuery('');
  };

  const handleSelectBucket = (bucketId: string) => {
    setActiveView('bucket');
    setActiveBucketId(bucketId);
    setActiveFolderId(null);
    setSearchQuery('');
  };

  const handleSelectFolder = (folderId: string | null) => {
    setActiveView('bucket');
    setActiveFolderId(folderId);
    setSearchQuery('');
  };

  const handleNavigateFromSearch = (bucketId: string, folderId: string | null) => {
    setActiveView('bucket');
    setActiveBucketId(bucketId);
    setActiveFolderId(folderId);
    setSearchQuery('');
  };

  const handleCreateBucket = async (name: string, description: string) => {
    setIsCreatingBucket(true);
    try {
      const created = await createBucket(name, description);
      setBuckets((prev) => [...prev, created]);
      setActiveView('bucket');
      setActiveBucketId(created.id);
      setActiveFolderId(null);
      setSearchQuery('');
      setIsCreateBucketOpen(false);
      pushToast('success', `Bucket "${created.name}" berhasil dibuat.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat bucket.';
      pushToast('error', msg);
      throw err;
    } finally {
      setIsCreatingBucket(false);
    }
  };

  const handleSeedStandardBuckets = async () => {
    setIsSeedingBuckets(true);
    try {
      const created = await createStandardAcademicBuckets();
      if (created.length > 0) {
        setBuckets((prev) => [...prev, ...created]);
        setActiveBucketId(created[0].id);
        setActiveFolderId(null);
        pushToast('success', `${created.length} bucket standar akademik berhasil dibuat.`);
      } else {
        await loadWorkspace();
        pushToast('info', 'Bucket standar akademik sudah tersedia.');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat 5 bucket standar akademik.';
      pushToast('error', msg);
    } finally {
      setIsSeedingBuckets(false);
    }
  };

  const handleUpdateBucket = async (
    bucketId: string,
    name: string,
    description: string
  ) => {
    setIsUpdatingBucket(true);
    try {
      const updated = await updateBucket(bucketId, name, description);
      setBuckets((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setIsEditBucketOpen(false);
      pushToast('success', `Bucket "${updated.name}" berhasil diperbarui.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui bucket.';
      pushToast('error', msg);
      throw err;
    } finally {
      setIsUpdatingBucket(false);
    }
  };

  const handleCreateFolder = async (name: string) => {
    if (!activeBucket) return;
    setIsCreatingFolder(true);
    try {
      const created = await createFolder(activeBucket.id, activeFolderId, name);
      setFolders((prev) => [...prev, created]);
      setIsCreateFolderOpen(false);
      pushToast('success', `Folder "${created.name}" berhasil dibuat.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat folder.';
      pushToast('error', msg);
      throw err;
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleRenameFolder = async (folder: FolderRecord, newName: string) => {
    setIsRenamingFolder(true);
    try {
      const updated = await renameFolder(folder, newName);
      setFolders((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      setFolderPendingRename(null);
      pushToast('success', `Folder berhasil diubah namanya menjadi "${updated.name}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah nama folder.';
      pushToast('error', msg);
      throw err;
    } finally {
      setIsRenamingFolder(false);
    }
  };

  const handleRenameFile = async (file: FileRecord, newName: string) => {
    setIsRenamingFile(true);
    try {
      const updated = await renameFileRecord(file, newName);
      setFiles((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      setFilePendingRename(null);
      pushToast('success', `File berhasil diubah namanya menjadi "${updated.name}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah nama file.';
      pushToast('error', msg);
      throw err;
    } finally {
      setIsRenamingFile(false);
    }
  };

  const handleConfirmDeleteBucket = async () => {
    if (!activeBucket) return;
    const targetBucket = activeBucket;
    setIsDeletingBucket(true);
    try {
      await deleteBucket(targetBucket.id);
      const remaining = buckets.filter((b) => b.id !== targetBucket.id);
      setBuckets(remaining);
      setFolders((prev) => prev.filter((f) => f.bucket_id !== targetBucket.id));
      setFiles((prev) => prev.filter((f) => f.bucket_id !== targetBucket.id));
      setActiveBucketId(remaining[0]?.id ?? null);
      if (remaining.length === 0) {
        setActiveView('dashboard');
      }
      setActiveFolderId(null);
      setIsDeleteBucketOpen(false);
      pushToast('success', `Bucket "${targetBucket.name}" berhasil dihapus.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus bucket.';
      pushToast('error', msg);
    } finally {
      setIsDeletingBucket(false);
    }
  };

  const handleFilesSelected = async (incomingFiles: FileList | File[]) => {
    if (!activeBucket) {
      pushToast('error', 'Pilih bucket terlebih dahulu sebelum mengunggah file.');
      return;
    }
    const fileArray = Array.from(incomingFiles);
    if (fileArray.length === 0) return;

    setIsUploading(true);
    const folderSegments = breadcrumbs.map((f) => f.name);
    let successCount = 0;

    try {
      for (const file of fileArray) {
        const validation = validateAllowedFile(file);
        if (!validation.valid) {
          pushToast(
            'error',
            validation.error ?? `Format file "${file.name}" tidak didukung.`
          );
          continue;
        }

        try {
          const uploaded = await uploadFileToBucket({
            bucket: activeBucket,
            folderId: activeFolderId,
            folderSegments,
            file,
          });
          setFiles((prev) => [uploaded, ...prev]);
          successCount += 1;
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : `Gagal mengunggah "${file.name}".`;
          pushToast('error', msg);
        }
      }

      if (successCount > 0) {
        pushToast(
          'success',
          successCount === 1
            ? '1 file berhasil diunggah.'
            : `${successCount} file berhasil diunggah.`
        );
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmDeleteFile = async () => {
    if (!filePendingDelete) return;
    const targetFile = filePendingDelete;
    setIsDeletingFile(true);
    try {
      await deleteFileRecord(targetFile);
      setFiles((prev) => prev.filter((f) => f.id !== targetFile.id));
      setFilePendingDelete(null);
      pushToast('success', `File "${targetFile.name}" berhasil dihapus.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus file.';
      pushToast('error', msg);
    } finally {
      setIsDeletingFile(false);
    }
  };

  const folderDeleteStats = React.useMemo(() => {
    if (!folderPendingDelete) {
      return { folderIds: [] as string[], subfolderCount: 0, fileCount: 0 };
    }
    return getFolderDeleteStats(folderPendingDelete.id, folders, files);
  }, [folderPendingDelete, folders, files]);

  const handleConfirmDeleteFolder = async () => {
    if (!folderPendingDelete) return;
    const targetFolder = folderPendingDelete;
    setIsDeletingFolder(true);
    try {
      const deletedIds = await deleteFolderRecord(targetFolder);
      const deletedSet = new Set(deletedIds);
      setFolders((prev) => prev.filter((f) => !deletedSet.has(f.id)));
      setFiles((prev) =>
        prev.filter((f) => f.folder_id === null || !deletedSet.has(f.folder_id))
      );
      if (activeFolderId && deletedSet.has(activeFolderId)) {
        setActiveFolderId(targetFolder.parent_id);
      }
      setFolderPendingDelete(null);
      pushToast('success', `Folder "${targetFolder.name}" berhasil dihapus.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus folder.';
      pushToast('error', msg);
    } finally {
      setIsDeletingFolder(false);
    }
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900">
      {/* Sidebar Kiri */}
      <Sidebar
        buckets={buckets}
        files={files}
        activeView={activeView}
        activeBucketId={activeBucketId}
        isLoading={isLoading}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectDashboard={handleSelectDashboard}
        onSelectBucket={handleSelectBucket}
        onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
      />

      {/* Panel Kanan */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <TopHeader
          activeView={activeView}
          activeBucket={activeBucket}
          breadcrumbs={breadcrumbs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectFolder={handleSelectFolder}
          onOpenNewFolder={() => setIsCreateFolderOpen(true)}
          onOpenEditBucket={() => setIsEditBucketOpen(true)}
          onTriggerUpload={triggerFilePicker}
          onOpenDeleteBucket={() => setIsDeleteBucketOpen(true)}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          isUploading={isUploading}
        />

        {/* Hidden file input untuk tombol Unggah file */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.mp4,.webm,.mov,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/jpeg,video/mp4,video/webm,video/quicktime"
          className="sr-only"
          aria-label="Pilih file untuk diunggah"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void handleFilesSelected(e.target.files);
            }
          }}
        />

        {/* Area Utama */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {loadError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadWorkspace()}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-100 whitespace-nowrap"
              >
                Coba lagi
              </button>
            </div>
          )}

          {searchQuery.trim() !== '' ? (
            <ContentList
              isLoading={isLoading}
              isSeedingBuckets={isSeedingBuckets}
              buckets={buckets}
              activeBucket={activeBucket}
              currentFolders={currentFolders}
              currentFiles={currentFiles}
              searchQuery={searchQuery}
              searchResults={searchResults}
              onSeedStandardBuckets={() => void handleSeedStandardBuckets()}
              onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
              onEnterFolder={(folderId) => setActiveFolderId(folderId)}
              onNavigateToLocation={handleNavigateFromSearch}
              onRequestRenameFolder={(folder) => setFolderPendingRename(folder)}
              onRequestRenameFile={(file) => setFilePendingRename(file)}
              onRequestDeleteFolder={(folder) => setFolderPendingDelete(folder)}
              onRequestDeleteFile={(file) => setFilePendingDelete(file)}
              onClearSearch={() => setSearchQuery('')}
            />
          ) : activeView === 'dashboard' ? (
            <DashboardView
              buckets={buckets}
              folders={folders}
              files={files}
              isLoading={isLoading}
              isSeedingBuckets={isSeedingBuckets}
              onSelectBucket={handleSelectBucket}
              onNavigateToLocation={handleNavigateFromSearch}
              onSeedStandardBuckets={() => void handleSeedStandardBuckets()}
              onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
            />
          ) : (
            <>
              {activeBucket && (
                <DropUploadArea
                  targetPathLabel={targetPathLabel}
                  isUploading={isUploading}
                  onFilesSelected={(filesList) => void handleFilesSelected(filesList)}
                  onOpenPicker={triggerFilePicker}
                />
              )}

              <ContentList
                isLoading={isLoading}
                isSeedingBuckets={isSeedingBuckets}
                buckets={buckets}
                activeBucket={activeBucket}
                currentFolders={currentFolders}
                currentFiles={currentFiles}
                searchQuery={searchQuery}
                searchResults={searchResults}
                onSeedStandardBuckets={() => void handleSeedStandardBuckets()}
                onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
                onEnterFolder={(folderId) => setActiveFolderId(folderId)}
                onNavigateToLocation={handleNavigateFromSearch}
                onRequestRenameFolder={(folder) => setFolderPendingRename(folder)}
                onRequestRenameFile={(file) => setFilePendingRename(file)}
                onRequestDeleteFolder={(folder) => setFolderPendingDelete(folder)}
                onRequestDeleteFile={(file) => setFilePendingDelete(file)}
                onClearSearch={() => setSearchQuery('')}
              />
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <CreateBucketModal
        isOpen={isCreateBucketOpen}
        isSubmitting={isCreatingBucket}
        onClose={() => setIsCreateBucketOpen(false)}
        onSubmit={handleCreateBucket}
      />

      <EditBucketModal
        bucket={isEditBucketOpen ? activeBucket : null}
        isSubmitting={isUpdatingBucket}
        onClose={() => setIsEditBucketOpen(false)}
        onSubmit={handleUpdateBucket}
      />

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        isSubmitting={isCreatingFolder}
        locationLabel={targetPathLabel}
        onClose={() => setIsCreateFolderOpen(false)}
        onSubmit={handleCreateFolder}
      />

      <RenameFolderModal
        folder={folderPendingRename}
        isSubmitting={isRenamingFolder}
        onClose={() => setFolderPendingRename(null)}
        onSubmit={handleRenameFolder}
      />

      <RenameFileModal
        file={filePendingRename}
        isSubmitting={isRenamingFile}
        onClose={() => setFilePendingRename(null)}
        onSubmit={handleRenameFile}
      />

      <DeleteBucketModal
        bucket={isDeleteBucketOpen ? activeBucket : null}
        fileCount={activeBucketFileCount}
        folderCount={activeBucketFolderCount}
        isDeleting={isDeletingBucket}
        onClose={() => setIsDeleteBucketOpen(false)}
        onConfirm={handleConfirmDeleteBucket}
      />

      <DeleteFolderModal
        folder={folderPendingDelete}
        subfolderCount={folderDeleteStats.subfolderCount}
        fileCount={folderDeleteStats.fileCount}
        isDeleting={isDeletingFolder}
        onClose={() => setFolderPendingDelete(null)}
        onConfirm={handleConfirmDeleteFolder}
      />

      <DeleteFileModal
        file={filePendingDelete}
        isDeleting={isDeletingFile}
        onClose={() => setFilePendingDelete(null)}
        onConfirm={handleConfirmDeleteFile}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
