import React from 'react';
import {
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Film,
} from 'lucide-react';
import { getFileCategory } from '../utils/storageUtils';

interface FileTypeIconProps {
  fileName: string;
  mimeType: string;
}

export const FileTypeIcon: React.FC<FileTypeIconProps> = ({ fileName, mimeType }) => {
  const category = getFileCategory(fileName, mimeType);
  switch (category) {
    case 'pdf':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-100">
          <FileText className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'docx':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
          <FileText className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'xlsx':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'jpg':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
          <FileImage className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'video':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
          <Film className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    default:
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
          <File className="h-4 w-4" aria-hidden="true" />
        </div>
      );
  }
};
