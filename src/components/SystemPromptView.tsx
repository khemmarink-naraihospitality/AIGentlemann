import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { DEFAULT_SYSTEM_INSTRUCTION } from '../director/logic';

interface SystemPromptViewProps {
  systemInstruction: string;
  onChangeSystemInstruction: (value: string) => void;
}

export function SystemPromptView({
  systemInstruction,
  onChangeSystemInstruction,
}: SystemPromptViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(systemInstruction);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isModified = systemInstruction.trim() !== DEFAULT_SYSTEM_INSTRUCTION.trim();

  return (
    <section aria-labelledby="system-prompt-heading" className="mx-auto max-w-[1120px] px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-8">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            id="system-prompt-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]"
          >
            System Instructions — Gentermann
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#949CA8]">
            ชุดคำสั่ง System Instructions ต้นฉบับสำหรับนำไปวางใน Google AI Studio (โมเดล Gemini Flash) หรือปรับแต่งเพิ่มเติมสำหรับเซสชันปัจจุบัน
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isModified && (
            <button
              type="button"
              onClick={() => onChangeSystemInstruction(DEFAULT_SYSTEM_INSTRUCTION)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#13161C] px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:bg-[#1C212C] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>คืนค่าต้นฉบับ</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>คัดลอก System Prompt แล้ว</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>คัดลอกไปใช้ใน AI Studio</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#13161C] p-5">
        <div className="mb-3 flex items-center justify-between gap-4">
          <label
            htmlFor="system-instruction-editor"
            className="text-xs font-medium text-[#C4CBD6]"
          >
            System Instructions (ใช้งานจริงใน API และพร้อมคัดลอก)
          </label>
          <span className="font-mono text-xs text-[#8A93A2]">
            {systemInstruction.length} chars
          </span>
        </div>

        <textarea
          id="system-instruction-editor"
          value={systemInstruction}
          onChange={(e) => onChangeSystemInstruction(e.target.value)}
          rows={18}
          className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D11] p-4 font-mono text-xs leading-relaxed text-[#E6E9EF] focus:border-amber-400 focus:outline-none"
        />
      </div>
    </section>
  );
}
