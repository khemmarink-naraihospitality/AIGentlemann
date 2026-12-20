import { useMemo, useState } from 'react';
import { Check, Copy, Search, Trash2, Upload } from 'lucide-react';
import { filterSavedPrompts, REVIEWER_OPTIONS } from '../director/logic';
import type { AspectRatio, SavedPrompt } from '../director/types';

interface PromptLibraryViewProps {
  items: SavedPrompt[];
  onLoadPrompt: (item: SavedPrompt) => void;
  onDeletePrompt: (id: string) => void;
  onGoToStudio: () => void;
}

export function PromptLibraryView({
  items,
  onLoadPrompt,
  onDeletePrompt,
  onGoToStudio,
}: PromptLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [aspectFilter, setAspectFilter] = useState<'all' | AspectRatio>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredItems = useMemo(
    () => filterSavedPrompts(items, { query, aspectRatio: aspectFilter }),
    [items, query, aspectFilter]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <section aria-labelledby="library-heading" className="mx-auto max-w-[1440px] px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-8">
      <div className="flex flex-col gap-6 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            id="library-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]"
          >
            Prompt Library
          </h1>
          <p className="mt-1.5 text-sm text-[#949CA8]">
            คลัง Master English Prompt และบันทึกมุมกล้องที่สร้างไว้สำหรับ Veo 3, Google Vids และ Runway
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A93A2]"
              aria-hidden="true"
            />
            <label htmlFor="library-search" className="sr-only">
              ค้นหา Prompt ที่บันทึกไว้
            </label>
            <input
              id="library-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาคำสั่ง, สินค้า, โมเดล..."
              className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#13161C] py-2 pl-9 pr-3 text-sm text-[#E6E9EF] placeholder:text-[#6E7785] focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by aspect ratio"
            className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#13161C] p-1"
          >
            {(['all', '9:16', '16:9'] as const).map((ratio) => {
              const active = aspectFilter === ratio;
              return (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectFilter(ratio)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#222733] text-[#F3F5F8]'
                      : 'text-[#949CA8] hover:text-[#E6E9EF]'
                  }`}
                >
                  {ratio === 'all' ? 'ทั้งหมด' : ratio}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 rounded-xl border border-white/[0.08] bg-[#13161C] p-10 text-center">
          <h2 className="font-display text-lg font-medium text-[#F3F5F8]">
            ยังไม่มี Prompt ที่บันทึกไว้
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#949CA8]">
            สร้าง Master English Prompt ในหน้า Director Studio แล้วกดบันทึกเพื่อเก็บไว้ใช้งานซ้ำได้ทันที
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-5 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300"
          >
            ไปที่ Director Studio
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/[0.08] bg-[#13161C] p-8 text-center">
          <p className="text-sm text-[#949CA8]">
            ไม่พบ Prompt ที่ตรงกับเงื่อนไขการค้นหา
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredItems.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#13161C] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {item.thumbnailUrl && (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 shrink-0 rounded-lg border border-white/[0.08] object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-semibold text-[#F3F5F8]">
                          {item.title}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#949CA8] font-mono">
                          <span>{item.aspectRatio}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.durationSeconds}s</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.targetEngine}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.mode === 'transition' ? '2 Frames' : '1 Frame'}</span>
                          {item.reviewerOption && item.reviewerOption !== 'none' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300">
                                {REVIEWER_OPTIONS.find((r) => r.id === item.reviewerOption)?.labelTh}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeletePrompt(item.id)}
                      aria-label={`Delete '${item.title}'`}
                      className="rounded-md p-2 text-[#8A93A2] transition-colors hover:bg-white/[0.06] hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="mt-4 text-xs text-[#949CA8]">
                    คำสั่ง: {item.thaiInstruction.trim() || 'วิเคราะห์ภาพอัตโนมัติ (Auto-Directed)'}
                  </p>

                  <div className="mt-3 rounded-lg border border-white/[0.06] bg-[#0B0D11] p-3.5">
                    <p className="line-clamp-4 text-sm leading-relaxed text-[#E6E9EF]">
                      {item.result.masterPrompt}
                    </p>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#A7B0BE]">
                    {item.result.directorsNotes}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                  <button
                    type="button"
                    onClick={() => onLoadPrompt(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#191E28] px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:bg-[#222836] whitespace-nowrap shrink-0"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>โหลดเข้าสตูดิโอ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.result.masterPrompt)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>คัดลอก Prompt</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
