import { AlertTriangle, X } from 'lucide-react';

interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  previewText?: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionModal({
  isOpen,
  title,
  description,
  previewText,
  confirmLabel,
  cancelLabel = 'ยกเลิก',
  variant = 'primary',
  isProcessing = false,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-xl border border-white/[0.12] bg-[#13161C] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className={`h-5 w-5 shrink-0 ${
                variant === 'danger' ? 'text-rose-400' : 'text-amber-400'
              }`}
              aria-hidden="true"
            />
            <h3
              id="confirm-modal-title"
              className="font-display text-base font-semibold text-[#F3F5F8]"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            aria-label="ปิดหน้าต่างยืนยัน"
            className="rounded-md p-1 text-[#8A93A2] hover:bg-white/[0.08] hover:text-[#E6E9EF] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#C4CBD6]">{description}</p>

        {previewText && (
          <div className="mt-3 max-h-40 overflow-y-auto rounded-lg border border-white/[0.08] bg-[#0B0D11] p-3 text-xs leading-relaxed text-[#E6E9EF] whitespace-pre-wrap">
            {previewText}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="min-h-[40px] rounded-lg border border-white/[0.12] bg-[#191E28] px-4 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:bg-[#222836] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isProcessing}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-amber-400 text-[#0B0D11] hover:bg-amber-300'
            }`}
          >
            {isProcessing ? 'กำลังดำเนินการ...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
