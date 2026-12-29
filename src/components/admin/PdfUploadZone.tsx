import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, Trash2, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { uploadFileToFirebaseStorage, deleteFileFromFirebaseStorage } from '../../services/storageService';

interface PdfUploadZoneProps {
  label: string;
  subLabel?: string;
  fileUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  folder: 'materials' | 'previousPapers';
  onFileUploaded: (url: string, fileName: string, fileSizeBytes?: number) => void;
  onFileRemoved: () => void;
  required?: boolean;
}

export const PdfUploadZone: React.FC<PdfUploadZoneProps> = ({
  label,
  subLabel = 'PDF फाइल मात्र (अधिकतम २० MB)',
  fileUrl,
  fileName,
  fileSizeBytes,
  folder,
  onFileUploaded,
  onFileRemoved,
  required = false
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const validateAndUpload = async (file: File) => {
    setErrorMsg(null);

    // Validate PDF type
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMsg('कृपया PDF फाइल मात्र अपलोड गर्नुहोस् (.pdf)');
      return;
    }

    // Validate size (max 25MB)
    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg('फाइलको आकार २५ MB भन्दा कम हुनुपर्छ।');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(20);

      // If replacing an existing file, clean it up in the background
      if (fileUrl && fileUrl.includes('firebasestorage.googleapis.com')) {
        deleteFileFromFirebaseStorage(fileUrl).catch(() => {});
      }

      setUploadProgress(50);
      const downloadUrl = await uploadFileToFirebaseStorage(file, folder);
      setUploadProgress(100);

      onFileUploaded(downloadUrl, file.name, file.size);
    } catch (err: any) {
      console.error('Upload error:', err);
      setErrorMsg('फाइल अपलोड गर्न असफल भयो। कृपया पुन: प्रयास गर्नुहोस्।');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndUpload(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      validateAndUpload(file);
    }
  };

  const handleRemoveExisting = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (fileUrl && fileUrl.includes('firebasestorage.googleapis.com')) {
      await deleteFileFromFirebaseStorage(fileUrl);
    }
    onFileRemoved();
  };

  // Derive friendly file name from URL if not provided
  const displayFileName = fileName || (fileUrl ? decodeURIComponent(fileUrl.split('/').pop()?.split('?')[0]?.replace(/^[^_]*_/, '') || 'Document.pdf') : '');

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        <span className="text-[11px] text-slate-400">{subLabel}</span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* When a file is already uploaded / present */}
      {fileUrl ? (
        <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 bg-rose-600 text-white rounded">
                  PDF
                </span>
                <span className="text-xs font-bold text-slate-900 truncate block">
                  {displayFileName || 'अपलोड गरिएको PDF'}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                {fileSizeBytes && <span>{formatFileSize(fileSizeBytes)}</span>}
                <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  अपलोड सम्पन्न
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1 transition-colors shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>PDF हेर्नुहोस्</span>
            </a>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1 transition-colors shadow-2xs"
              title="नयाँ PDF चयन गरी बदल्नुहोस्"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>फेर्नुहोस्</span>
            </button>

            <button
              type="button"
              onClick={handleRemoveExisting}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              title="PDF हटाउनुहोस्"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Empty / Upload Dropzone */
        <div
          onClick={() => !isUploading && fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative p-5 sm:p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/80 scale-[1.01]'
              : 'border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/30 bg-slate-50/50'
          } ${isUploading ? 'pointer-events-none opacity-80' : ''}`}
        >
          {isUploading ? (
            <div className="space-y-2.5 py-2">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center animate-spin">
                <Loader2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Firebase Storage मा PDF सुरक्षित हुँदैछ...
                </p>
                <div className="w-48 h-1.5 bg-slate-200 rounded-full mx-auto mt-2 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="w-11 h-11 rounded-2xl bg-emerald-100/80 text-emerald-800 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  यहाँ PDF फाइल ड्र्याग गर्नुहोस् वा <span className="text-emerald-700 underline underline-offset-2">क्लिक गरी छान्नुहोस्</span>
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  मोबाइल वा कम्प्युटरबाट सिधै .pdf फाइल अपलोड हुन्छ
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-1.5 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
