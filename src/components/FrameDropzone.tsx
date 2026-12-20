import { useRef, useState } from 'react';
import { FolderOpen, ImagePlus, Trash2 } from 'lucide-react';
import type { FrameInput } from '../director/types';

interface FrameDropzoneProps {
  slotLabel: string;
  slotHint: string;
  frame: FrameInput | null;
  onSelectFile: (file: File) => void;
  onClear: () => void;
  onPickFromDrive?: () => void;
  inputId: string;
}

export function FrameDropzone({
  slotLabel,
  slotHint,
  frame,
  onSelectFile,
  onClear,
  onPickFromDrive,
  inputId,
}: FrameDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImgError(false);
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setImgError(false);
      onSelectFile(file);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-lg border transition-colors duration-150 overflow-hidden ${
        isDragging
          ? 'border-amber-400 bg-amber-400/5'
          : 'border-white/[0.09] bg-[#0B0D11]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-[#101319] px-3 py-2">
        <span className="truncate text-xs font-medium text-[#D5DAE2]">{slotLabel}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {onPickFromDrive && (
            <button
              type="button"
              onClick={onPickFromDrive}
              aria-label={`เลือกภาพจาก Google Picker สำหรับ ${slotLabel}`}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-amber-300 transition-colors hover:bg-amber-400/10 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Drive Picker</span>
            </button>
          )}
          {frame && (
            <button
              type="button"
              onClick={onClear}
              aria-label={`Remove ${slotLabel}`}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#949CA8] transition-colors hover:bg-white/[0.06] hover:text-rose-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลบภาพ</span>
            </button>
          )}
        </div>
      </div>

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      {frame ? (
        <div className="relative bg-[#07090C]">
          {!imgError ? (
            <img
              src={frame.previewUrl}
              alt={frame.label || slotLabel}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-32 sm:h-44 w-full object-contain bg-[#07090C]"
            />
          ) : (
            <div className="flex h-44 w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#161B24] to-[#0E1117] px-4 text-center">
              <ImagePlus className="h-6 w-6 text-[#949CA8]" aria-hidden="true" />
              <span className="text-xs text-[#949CA8]">{frame.label}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] bg-[#101319] px-3 py-2">
            <span className="truncate text-xs text-[#C4CBD6]">{frame.label}</span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            >
              เปลี่ยนภาพ
            </button>
          </div>
        </div>
      ) : (
        <div className="flex h-44 w-full flex-col items-center justify-center gap-2.5 bg-[#0B0D11] px-4 text-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2 rounded-lg px-4 py-3 transition-colors hover:bg-[#11151E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ImagePlus className="h-6 w-6 text-[#949CA8]" aria-hidden="true" />
            <span className="text-sm font-medium text-[#E6E9EF]">
              อัปโหลดรูปภาพ หรือ ลากมาวาง
            </span>
            <span className="text-xs text-[#8A93A2]">{slotHint}</span>
          </button>
          {onPickFromDrive && (
            <button
              type="button"
              onClick={onPickFromDrive}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#13161C] px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:border-amber-400/50 hover:bg-[#1A1F29]"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เลือกจาก Google Drive (Picker)</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
