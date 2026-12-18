import React from 'react';
import { Loader2, UploadCloud } from 'lucide-react';

interface DropUploadAreaProps {
  targetPathLabel: string;
  isUploading: boolean;
  onFilesSelected: (files: FileList | File[]) => void;
  onOpenPicker: () => void;
}

export const DropUploadArea: React.FC<DropUploadAreaProps> = ({
  targetPathLabel,
  isUploading,
  onFilesSelected,
  onOpenPicker,
}) => {
  const [isDragging, setIsDragging] = React.useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isUploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed transition-colors px-6 py-6 text-center ${
        isDragging
          ? 'border-emerald-500 bg-emerald-50/70'
          : 'border-slate-300 bg-white hover:border-slate-400'
      }`}
    >
      <div className="mx-auto flex max-w-xl flex-col items-center gap-2">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-full ${
            isDragging ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {isUploading ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <p className="text-sm font-medium text-slate-800">
          Seret file ke sini untuk mengunggah ke{' '}
          <span className="font-mono font-semibold text-emerald-700">
            {targetPathLabel}
          </span>
        </p>

        <p className="text-xs text-slate-500">
          Format yang diterima: PDF (.pdf), DOCX (.docx), XLSX (.xlsx), JPG (.jpg / .jpeg), MP4 (.mp4), WEBM (.webm), MOV (.mov) · Maksimal 50 MB
        </p>

        <button
          type="button"
          onClick={onOpenPicker}
          disabled={isUploading}
          className="mt-0.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          Pilih file dari perangkat
        </button>
      </div>
    </div>
  );
};
