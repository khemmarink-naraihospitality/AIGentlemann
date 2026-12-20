import { useRef, useState, type RefObject } from 'react';
import {
  Bookmark,
  Check,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  Film,
  HardDriveUpload,
  Loader2,
  MessageSquare,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  DURATION_OPTIONS,
  formatMasterPromptForClipboard,
  QUICK_THAI_PROMPTS,
  REVIEWER_OPTIONS,
  SAMPLE_SCENES,
  TARGET_ENGINES,
  VISUAL_STYLES,
} from '../director/logic';
import type {
  AspectRatio,
  DirectorResult,
  FrameInput,
  FrameMode,
  ReviewerOption,
  SampleScene,
  TargetEngine,
  VisualStyleId,
} from '../director/types';
import {
  ATMOSPHERE_OPTIONS,
  buildMp4DownloadFilename,
  CAMERA_MOTION_OPTIONS,
  REVIEWER_ASSET_PATHS,
  type AtmosphereEffectId,
  type CameraMotionId,
  type RenderedVideoOutput,
} from '../director/videoEngine';
import { FrameDropzone } from './FrameDropzone';

interface DirectorStudioProps {
  mode: FrameMode;
  onModeChange: (mode: FrameMode) => void;
  frame1: FrameInput | null;
  frame2: FrameInput | null;
  onUploadFrame1: (file: File) => void;
  onUploadFrame2: (file: File) => void;
  onClearFrame1: () => void;
  onClearFrame2: () => void;
  onLoadSample: (scene: SampleScene) => void;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  durationSeconds: number;
  onDurationChange: (seconds: number) => void;
  visualStyle: VisualStyleId;
  onVisualStyleChange: (style: VisualStyleId) => void;
  targetEngine: TargetEngine;
  onTargetEngineChange: (engine: TargetEngine) => void;
  reviewerOption: ReviewerOption;
  onReviewerOptionChange: (option: ReviewerOption) => void;
  customReviewerImage: string | null;
  onUploadCustomReviewer: (file: File) => void;
  onResetCustomReviewer: () => void;
  reviewerSpeechScript: string;
  onReviewerSpeechScriptChange: (text: string) => void;
  showSubtitles: boolean;
  onShowSubtitlesChange: (show: boolean) => void;
  cameraMotion: CameraMotionId;
  onCameraMotionChange: (motion: CameraMotionId) => void;
  atmosphere: AtmosphereEffectId;
  onAtmosphereChange: (effect: AtmosphereEffectId) => void;
  thaiInstruction: string;
  onThaiInstructionChange: (text: string) => void;
  isRenderingVideo: boolean;
  videoProgress: number;
  videoRenderStage: string;
  videoOutput: RenderedVideoOutput | null;
  videoError: string | null;
  previewCanvasRef: RefObject<HTMLCanvasElement | null>;
  onCreateVideo: () => void;
  onCancelVideo: () => void;
  isGeneratingPrompt: boolean;
  promptErrorMessage: string | null;
  result: DirectorResult | null;
  isSavedCurrent: boolean;
  onGeneratePrompt: () => void;
  onSaveResult: () => void;
  needsWorkspaceAuth: boolean;
  isSigningInWorkspace: boolean;
  workspaceUserEmail?: string | null;
  onSignInWorkspace: () => void;
  onPickFromDrive: (target: 'frame1' | 'frame2' | 'reviewer') => void;
  onOpenWorkspaceTab: (tab: 'drive' | 'chat') => void;
  onQuickUploadVideoToDrive: () => void;
  isUploadingVideoToDrive: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DirectorStudio({
  mode,
  onModeChange,
  frame1,
  frame2,
  onUploadFrame1,
  onUploadFrame2,
  onClearFrame1,
  onClearFrame2,
  onLoadSample,
  aspectRatio,
  onAspectRatioChange,
  durationSeconds,
  onDurationChange,
  visualStyle,
  onVisualStyleChange,
  targetEngine,
  onTargetEngineChange,
  reviewerOption,
  onReviewerOptionChange,
  customReviewerImage,
  onUploadCustomReviewer,
  onResetCustomReviewer,
  reviewerSpeechScript,
  onReviewerSpeechScriptChange,
  showSubtitles,
  onShowSubtitlesChange,
  cameraMotion,
  onCameraMotionChange,
  atmosphere,
  onAtmosphereChange,
  thaiInstruction,
  onThaiInstructionChange,
  isRenderingVideo,
  videoProgress,
  videoRenderStage,
  videoOutput,
  videoError,
  previewCanvasRef,
  onCreateVideo,
  onCancelVideo,
  isGeneratingPrompt,
  promptErrorMessage,
  result,
  isSavedCurrent,
  onGeneratePrompt,
  onSaveResult,
  needsWorkspaceAuth,
  isSigningInWorkspace,
  workspaceUserEmail,
  onSignInWorkspace,
  onPickFromDrive,
  onOpenWorkspaceTab,
  onQuickUploadVideoToDrive,
  isUploadingVideoToDrive,
}: DirectorStudioProps) {
  const [copiedMode, setCopiedMode] = useState<'prompt' | 'full' | null>(null);
  const videoSectionRef = useRef<HTMLElement>(null);
  const reviewerFileInputRef = useRef<HTMLInputElement>(null);

  const scrollToVideoOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        videoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleCopy = async (copyType: 'prompt' | 'full') => {
    if (!result) return;
    const text = formatMasterPromptForClipboard(result, {
      includeNotes: copyType === 'full',
      aspectRatio,
      durationSeconds,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(copyType);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const quickPrompts = QUICK_THAI_PROMPTS.filter(
    (item) => item.mode === mode || mode === 'single'
  );

  const activeReviewer =
    REVIEWER_OPTIONS.find((item) => item.id === reviewerOption) ?? REVIEWER_OPTIONS[0];
  const [chatMode, setChatMode] = useState(false)
  const [notice, setNotice] = useState('')
  const chatActive = chatMode && reviewerOption === 'none'
  const movement = mode === 'transition'
    ? 'เริ่มจากภาพแรกแล้วเปลี่ยนผ่านอย่างนุ่มนวลไปจบที่ภาพที่สอง'
    : CAMERA_MOTION_OPTIONS.find(item => item.id === cameraMotion)?.labelTh
  const light = ATMOSPHERE_OPTIONS.find(item => item.id === atmosphere)?.labelTh
  const [withPresenter, setWithPresenter] = useState(false)
  const [presenter, setPresenter] = useState('ผู้หญิง')
  const [highlights, setHighlights] = useState('')
  const [speech, setSpeech] = useState('')
  const request = [
    `สร้างวิดีโอจากภาพแนบ ${mode === 'transition' ? 2 : 1} ภาพ สัดส่วน ${aspectRatio} ความยาว ${durationSeconds} วินาที`,
    `การเคลื่อนกล้อง: ${movement} บรรยากาศและแสง: ${light}`,
    'รักษารูปร่าง สี และรายละเอียดของวัตถุหลัก ให้การเคลื่อนไหวต่อเนื่องและไม่กระตุก',
    thaiInstruction.trim(),
    withPresenter && `ให้${presenter}วัยผู้ใหญ่รีวิวสินค้า ถือสินค้าให้เห็นชัดและสาธิตวิธีใช้ตามความเหมาะสม พูดภาษาไทยเป็นธรรมชาติ ให้ปากตรงกับเสียง`,
    withPresenter && highlights.trim() && `จุดเด่นสินค้า: ${highlights.trim()}`,
    withPresenter && (speech.trim() ? `ใช้บทพูดภาษาไทยตามนี้: ${speech.trim()}` : 'เขียนบทพูดสั้นให้พอดีกับเวลาคลิป ใช้ข้อมูลที่ให้เท่านั้น ไม่กล่าวอ้างเกินจริง'),
    'ส่งวิดีโอ MP4 ที่ดาวน์โหลดได้ หากไม่รองรับการสร้างไฟล์ให้แจ้งข้อจำกัดก่อน'
  ].filter(Boolean).join('\n')
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(request)
      setNotice(request)
    } catch {
      document.querySelector<HTMLTextAreaElement>('#external-prompt')?.select()
      setNotice('manual')
    }
  }
  const elapsedSeconds = (videoProgress * durationSeconds).toFixed(1);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-8">
      {/* Studio intro row */}
      <div className="mb-6 flex flex-col gap-4 border-b border-white/[0.08] pb-5 md:mb-8 md:pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
          <h1 className="font-display text-xl font-semibold tracking-tight text-[#F3F5F8] sm:text-3xl text-balance">
            Generate Your Vedio
          </h1>
          {needsWorkspaceAuth ? (
            <GoogleSignInButton
              onClick={onSignInWorkspace}
              label="เชื่อม Drive และ Chat"
              loading={isSigningInWorkspace}
            />
          ) : (
            <button
              type="button"
              onClick={() => onOpenWorkspaceTab('drive')}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="truncate max-w-[200px]">
                {workspaceUserEmail || 'Google Workspace เชื่อมต่อแล้ว'}
              </span>
            </button>
          )}
        </div>

        {/* Sample scene switcher */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-[#8A93A2] mr-1">
            ภาพตัวอย่าง:
          </span>
          {SAMPLE_SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => onLoadSample(scene)}
              className="min-h-[40px] rounded-lg border border-white/[0.1] bg-[#13161C] px-3 py-2 text-xs font-medium text-[#D5DAE2] transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {scene.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column studio grid */}
      <div className="grid grid-cols-1 gap-6 md:gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Shot Setup & Inputs */}
        <section
          aria-labelledby="setup-heading"
          className="rounded-xl border border-white/[0.08] bg-[#13161C] p-4 sm:p-6 lg:col-span-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2
              id="setup-heading"
              className="font-display text-base font-semibold text-[#F3F5F8]"
            >
              1. เลือกภาพและตั้งค่าวิดีโอ
            </h2>

            {/* Segmented Mode Control */}
            <div
              role="group"
              aria-label="Frame mode"
              className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D11] p-1 sm:flex sm:items-center"
            >
              <button
                type="button"
                onClick={() => onModeChange('single')}
                aria-pressed={mode === 'single'}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'single'
                    ? 'bg-[#222834] text-[#F3F5F8]'
                    : 'text-[#8A93A2] hover:text-[#E6E9EF]'
                }`}
              >
                1 ภาพ (Animate)
              </button>
              <button
                type="button"
                onClick={() => onModeChange('transition')}
                aria-pressed={mode === 'transition'}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'transition'
                    ? 'bg-[#222834] text-[#F3F5F8]'
                    : 'text-[#8A93A2] hover:text-[#E6E9EF]'
                }`}
              >
                2 ภาพ (Transition)
              </button>
            </div>
          </div>

          {/* Frame Dropzones */}
          <div
            className={`mt-5 grid gap-4 ${
              mode === 'transition' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <FrameDropzone
              inputId="frame-1-input"
              slotLabel={mode === 'transition' ? 'เฟรมที่ 1 · เริ่มต้น' : 'ภาพอ้างอิงหลัก'}
              slotHint="รองรับ PNG, JPG, WebP"
              frame={frame1}
              onSelectFile={onUploadFrame1}
              onClear={onClearFrame1}
              onPickFromDrive={() => onPickFromDrive('frame1')}
            />

            {mode === 'transition' && (
              <FrameDropzone
                inputId="frame-2-input"
                slotLabel="เฟรมที่ 2 · ปลายทาง"
                slotHint="ภาพเป้าหมายที่ต้องการเชื่อมถึง"
                frame={frame2}
                onSelectFile={onUploadFrame2}
                onClear={onClearFrame2}
                onPickFromDrive={() => onPickFromDrive('frame2')}
              />
            )}
          </div>

          {/* Technical Specs */}
          <div className="mt-6 border-t border-white/[0.07] pt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-2 block text-xs font-medium text-[#C4CBD6]">
                  สัดส่วนวิดีโอ (Aspect Ratio)
                </span>
                <div
                  role="group"
                  aria-label="Aspect Ratio"
                  className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D11] p-1"
                >
                  {(['9:16', '16:9'] as const).map((ratio) => {
                    const active = aspectRatio === ratio;
                    return (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => onAspectRatioChange(ratio)}
                        aria-pressed={active}
                        className={`rounded-md px-3 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-amber-400 text-[#0B0D11]'
                            : 'text-[#949CA8] hover:text-[#E6E9EF]'
                        }`}
                      >
                        {ratio}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-[#C4CBD6]">
                  ความยาวคลิป (Duration)
                </span>
                <div
                  role="group"
                  aria-label="Duration in seconds"
                  className="grid grid-cols-4 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D11] p-1"
                >
                  {DURATION_OPTIONS.map((sec) => {
                    const active = durationSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onDurationChange(sec)}
                        aria-pressed={active}
                        className={`rounded-md py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#222834] text-amber-300'
                            : 'text-[#949CA8] hover:text-[#E6E9EF]'
                        }`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="camera-motion-select"
                  className="mb-2 block text-xs font-medium text-[#C4CBD6]"
                >
                  การเคลื่อนกล้อง (Camera Motion)
                </label>
                <select
                  id="camera-motion-select"
                  value={cameraMotion}
                  onChange={(e) => onCameraMotionChange(e.target.value as CameraMotionId)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2.5 text-sm text-[#E6E9EF] focus:border-amber-400 focus:outline-none"
                >
                  {CAMERA_MOTION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.labelTh}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="atmosphere-select"
                  className="mb-2 block text-xs font-medium text-[#C4CBD6]"
                >
                  บรรยากาศและแสง (Atmosphere)
                </label>
                <select
                  id="atmosphere-select"
                  value={atmosphere}
                  onChange={(e) => onAtmosphereChange(e.target.value as AtmosphereEffectId)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2.5 text-sm text-[#E6E9EF] focus:border-amber-400 focus:outline-none"
                >
                  {ATMOSPHERE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.labelTh}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reviewer / Presenter Selector (Default: ไม่มีคนรีวิว) */}
            <div>
              <span className="mb-2 block text-xs font-medium text-[#C4CBD6]">
                โหมดการสร้างวิดีโอ
              </span>
              <div
                role="group"
                aria-label="โหมดการสร้างวิดีโอ"
                className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D11] p-1"
              >
                {REVIEWER_OPTIONS.filter(option => option.id === 'none').map((opt) => {
                  const active = !chatActive && reviewerOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setChatMode(false); onReviewerOptionChange(opt.id) }}
                      aria-pressed={active}
                      className={`${opt.id === 'none' ? 'order-first' : 'order-last'} min-h-[40px] sm:min-h-[38px] rounded-md px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        active
                          ? 'bg-[#222834] text-amber-300'
                          : 'text-[#949CA8] hover:text-[#E6E9EF]'
                      }`}
                    >
                      {opt.labelTh}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={chatActive}
                  onClick={() => { onReviewerOptionChange('none'); setChatMode(true); setNotice('') }}
                  className="min-h-10 rounded-md px-1 text-xs text-gray-300 aria-pressed:bg-[#222834] aria-pressed:text-amber-300"
                >สร้างพรอมต์สำหรับ ChatGPT หรือ Gemini ภายนอก</button>
              </div>
              {chatActive && (
                <div className="mt-3 space-y-3 rounded-lg bg-black/25 p-3 text-sm">
                  <label className="flex min-h-11 items-center gap-3 font-medium">
                    <input type="checkbox" role="switch" className="size-5 accent-amber-400" checked={withPresenter} onChange={e => setWithPresenter(e.target.checked)} />
                    มีคนรีวิวสินค้า
                  </label>
                  {withPresenter && <fieldset className="space-y-3">
                    <legend>ผู้รีวิวในพรอมต์</legend>
                    <div className="flex gap-5">
                      {['ผู้หญิง', 'ผู้ชาย'].map(value => (
                        <label key={value} className="flex min-h-10 items-center gap-2">
                          <input type="radio" name="prompt-presenter" className="accent-amber-400" checked={presenter === value} onChange={() => setPresenter(value)} />
                          {value}
                        </label>
                      ))}
                    </div>
                    <label className="block">จุดเด่นสินค้า
                      <input className="mt-1 w-full rounded border border-white/20 p-2" placeholder="เช่น ขวดเล็ก พกพาง่าย" value={highlights} onChange={e => setHighlights(e.target.value)} />
                    </label>
                    <label className="block">บทพูดภาษาไทย
                      <textarea className="mt-1 w-full rounded border border-white/20 p-2" placeholder="เว้นว่างเพื่อให้แชตปลายทางเขียนบท" value={speech} onChange={e => setSpeech(e.target.value)} />
                    </label>
                  </fieldset>}
                  <p>คัดลอกพรอมต์ไปวางในแชตที่เลือก แล้วแนบรูปเองตามลำดับ</p>
                  <textarea id="external-prompt" readOnly rows={7} aria-label="พรอมต์สร้างวิดีโอ" value={request} className="w-full rounded bg-black/30 p-3 text-sm" />
                  <button type="button" onClick={copyPrompt} className="rounded bg-amber-400 px-4 py-2 text-black">คัดลอกพรอมต์</button>
                  <p role="status">{notice === request ? 'คัดลอกแล้ว' : notice === 'manual' ? 'กรุณาคัดลอกข้อความที่เลือกไว้' : ''}</p>
                  <div className="flex flex-wrap gap-4 text-amber-300">
                    <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">เปิด ChatGPT ↗</a>
                    <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">เปิด Gemini ↗</a>
                  </div>
                  <p className="text-xs text-gray-300">เว็บสร้างข้อความบนเครื่อง ไม่ส่งภาพอัตโนมัติ การสร้างวิดีโอขึ้นอยู่กับบริการและโควตาของบัญชีปลายทาง</p>
                </div>
              )}
              {!chatActive && <p className="mt-2 text-xs leading-relaxed text-gray-300">
                {reviewerOption === 'none'
                  ? 'ขยับภาพเดิมบนเครื่อง ไม่มีคนรีวิว ไม่เสียค่า AI'
                  : 'ใช้ Gemini สร้างบทและเสียงรีวิว อาจมีค่าใช้จ่าย'}
              </p>}
              {reviewerOption !== 'none' && (
                <div className="mt-2.5 space-y-3 rounded-lg border border-white/[0.08] bg-[#0B0D11] p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={customReviewerImage || REVIEWER_ASSET_PATHS[reviewerOption]}
                      alt={activeReviewer.labelTh}
                      className="h-14 w-11 shrink-0 rounded-md border border-white/[0.1] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#E6E9EF]">
                        {activeReviewer.labelTh}ถือสินค้าจริงในมือ + พูดอธิบายในไฟล์ .mp4
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8A93A2]">
                        สร้างเสียงพูดภาษาไทยอธิบายสินค้าพร้อมขยับปากและถือสินค้าในภาพเดียวกัน
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <input
                          ref={reviewerFileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onUploadCustomReviewer(file);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => reviewerFileInputRef.current?.click()}
                          className="text-[11px] font-medium text-amber-400 hover:text-amber-300 underline-offset-2 hover:underline"
                        >
                          เปลี่ยนภาพผู้รีวิวเอง
                        </button>
                        {customReviewerImage && (
                          <button
                            type="button"
                            onClick={onResetCustomReviewer}
                            className="text-[11px] text-[#8A93A2] hover:text-[#E6E9EF]"
                          >
                            ใช้ภาพเริ่มต้น
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/[0.06] pt-2.5 space-y-2">
                    <label
                      htmlFor="reviewer-speech-input"
                      className="block text-[11px] font-medium text-[#C4CBD6]"
                    >
                      บทพูดอธิบายสินค้า (ไม่บังคับ — เว้นว่างให้ AI คิดบทพูดให้ตามภาพสินค้า)
                    </label>
                    <input
                      id="reviewer-speech-input"
                      type="text"
                      value={reviewerSpeechScript}
                      onChange={(e) => onReviewerSpeechScriptChange(e.target.value)}
                      placeholder="เช่น เซรั่มขวดนี้ช่วยเติมความชุ่มชื้นให้ผิวดูโกลว์ใสมากค่ะ"
                      className="w-full rounded-md border border-white/[0.1] bg-[#13161C] px-2.5 py-1.5 text-xs text-[#E6E9EF] placeholder:text-[#666F7D] focus:border-amber-400 focus:outline-none"
                    />
                    <label className="inline-flex items-center gap-2 text-[11px] text-[#C4CBD6] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showSubtitles}
                        onChange={(e) => onShowSubtitlesChange(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-white/20 bg-[#13161C] accent-amber-400"
                      />
                      <span>แสดงคำบรรยายพูดบนวิดีโอ</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Optional Thai Instruction Input */}
          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="thai-instruction-input"
                className="text-xs font-medium text-[#C4CBD6]"
              >
                คำสั่งเพิ่มเติมภาษาไทย (ไม่บังคับ — เว้นว่างได้)
              </label>
              <span className="font-mono text-xs text-[#8A93A2]">
                {thaiInstruction.length} chars
              </span>
            </div>

            <textarea
              id="thai-instruction-input"
              value={thaiInstruction}
              onChange={(e) => onThaiInstructionChange(e.target.value)}
              rows={3}
              placeholder="เว้นว่างได้เลยแล้วกดสร้างวิดีโอ หรือพิมพ์เพิ่มเติมสำหรับสร้าง Master Prompt เช่น ซูมเข้าไปที่สินค้าพร้อมละอองน้ำ"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] p-3 text-sm leading-relaxed text-[#E6E9EF] placeholder:text-[#666F7D] focus:border-amber-400 focus:outline-none"
            />

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#8A93A2]">ตัวอย่างคำสั่ง:</span>
              {quickPrompts.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onThaiInstructionChange(preset.text)}
                  className="rounded-md border border-white/[0.08] bg-[#0E1117] px-2.5 py-1 text-xs text-[#B6BECA] transition-colors hover:border-white/[0.2] hover:text-[#F3F5F8] whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Validation / Error Banners */}
          {videoError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
            >
              {videoError}
            </div>
          )}

          {/* Primary & Secondary CTAs */}
          <div className="mt-6 space-y-3">
            {isRenderingVideo ? (
              <button
                type="button"
                onClick={onCancelVideo}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/15 px-5 py-3 text-sm font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>ยกเลิกการเรนเดอร์ ({elapsedSeconds}s / {durationSeconds}s)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (chatActive) {
                    void copyPrompt()
                    document.getElementById('external-prompt')?.scrollIntoView({block: 'center'})
                    return
                  }
                  scrollToVideoOnMobile();
                  onCreateVideo();
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-sm font-semibold text-[#0B0D11] transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{chatActive ? 'คัดลอกพรอมต์สำหรับแชตภายนอก' : reviewerOption === 'none' ? 'สร้างวิดีโอฟรี' : 'สร้างวิดีโอพร้อมเสียงรีวิว'}</span>
              </button>
            )}

            <details id="prompt-options" className="space-y-3">
              <summary className="cursor-pointer py-3 text-sm text-amber-300">ตั้งค่าและสร้างพรอมต์ด้วย Gemini</summary>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="visual-style-select"
                    className="mb-2 block text-xs font-medium text-[#C4CBD6]"
                  >
                    สไตล์ภาพ
                  </label>
                  <select
                    id="visual-style-select"
                    value={visualStyle}
                    onChange={(e) => onVisualStyleChange(e.target.value as VisualStyleId)}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2.5 text-sm text-[#E6E9EF] focus:border-amber-400 focus:outline-none"
                  >
                    {VISUAL_STYLES.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.labelTh}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="target-engine-select"
                    className="mb-2 block text-xs font-medium text-[#C4CBD6]"
                  >
                    โมเดลปลายทาง (Veo / Vids)
                  </label>
                  <select
                    id="target-engine-select"
                    value={targetEngine}
                    onChange={(e) => onTargetEngineChange(e.target.value as TargetEngine)}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2.5 text-sm text-[#E6E9EF] focus:border-amber-400 focus:outline-none"
                  >
                    {TARGET_ENGINES.map((engine) => (
                      <option key={engine.id} value={engine.id}>
                        {engine.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  scrollToVideoOnMobile();
                  onGeneratePrompt();
                }}
                disabled={isGeneratingPrompt}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#181C25] px-5 py-2.5 text-xs font-medium text-[#E6E9EF] transition-colors duration-150 hover:border-white/[0.22] hover:bg-[#202633] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {isGeneratingPrompt ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>กำลังให้ Gemini คิด Master Prompt...</span>
                  </>
                ) : (
                  <>
                    <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>สร้าง Master Prompt ด้วย Gemini</span>
                  </>
                )}
              </button>
            </details>
          </div>
        </section>

        {/* Right Column: Instant Video Player & AI Director Output */}
        <section
          ref={videoSectionRef}
          aria-labelledby="output-heading"
          className="rounded-xl border border-white/[0.08] bg-[#13161C] p-4 sm:p-6 lg:col-span-7 space-y-6"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <h2
                id="output-heading"
                className="font-display text-base font-semibold text-[#F3F5F8]"
              >
                2. วิดีโอที่สร้างและ Master Prompt
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8A93A2] font-mono">
                <span>{aspectRatio}</span>
                <span aria-hidden="true">·</span>
                <span>{durationSeconds}s</span>
                <span aria-hidden="true">·</span>
                <span>{mode === 'transition' ? 'Start → End' : 'Single Frame'}</span>
                <span aria-hidden="true">·</span>
                <span>{activeReviewer.labelTh}</span>
                {videoOutput && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{videoOutput.width}×{videoOutput.height}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFileSize(videoOutput.sizeBytes)}</span>
                  </>
                )}
              </div>
            </div>

            {videoOutput && !isRenderingVideo && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <a
                  href={videoOutput.videoUrl}
                  download={buildMp4DownloadFilename(aspectRatio, videoOutput.durationSeconds)}
                  className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ดาวน์โหลดวิดีโอ (.mp4)</span>
                </a>
                <button
                  type="button"
                  onClick={onQuickUploadVideoToDrive}
                  disabled={isUploadingVideoToDrive}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#191E28] px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:border-amber-400/50 hover:text-amber-300 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isUploadingVideoToDrive ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <HardDriveUpload className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>บันทึกไป Drive</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWorkspaceTab('chat')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#191E28] px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>แชร์เข้า Chat</span>
                </button>
              </div>
            )}
          </div>

          {/* Video Stage: Rendering Canvas / Playable Video / Empty State */}
          <div className="rounded-lg border border-white/[0.08] bg-[#07090C] overflow-hidden">
            {/* Live Canvas shown while rendering */}
            <div className={isRenderingVideo ? 'block' : 'hidden'}>
              <div className="flex items-center justify-center bg-[#07090C] p-4">
                <canvas
                  ref={previewCanvasRef}
                  data-testid="video-render-canvas"
                  className={`rounded border border-white/[0.08] ${
                    aspectRatio === '9:16'
                      ? 'h-[360px] sm:h-[420px] w-auto aspect-[9/16]'
                      : 'w-full max-h-[340px] sm:max-h-[380px] aspect-video object-contain'
                  }`}
                />
              </div>
              <div className="border-t border-white/[0.08] bg-[#101319] px-4 py-3">
                <div className="flex items-center justify-between text-xs text-[#C4CBD6] mb-2">
                  <span>{videoRenderStage || 'กำลังเรนเดอร์วิดีโอแบบเรียลไทม์...'}</span>
                  <span className="font-mono text-amber-300">
                    {elapsedSeconds}s / {durationSeconds}.0s ({Math.round(videoProgress * 100)}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.round(videoProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Completed Playable Video */}
            {!isRenderingVideo && videoOutput && (
              <div className="flex flex-col items-center justify-center bg-[#07090C] p-4 gap-3">
                <video
                  key={videoOutput.videoUrl}
                  src={videoOutput.videoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  onLoadedData={(e) => {
                    const el = e.currentTarget;
                    el.play().catch(() => {
                      el.muted = true;
                      el.play().catch(() => {});
                    });
                  }}
                  data-testid="generated-video-player"
                  className={`rounded border border-white/[0.08] bg-black ${
                    aspectRatio === '9:16'
                      ? 'h-[360px] sm:h-[440px] w-auto max-w-full'
                      : 'w-full max-h-[360px] sm:max-h-[400px]'
                  }`}
                />
                {videoOutput.spokenScriptTh && (
                  <div className="w-full rounded-lg border border-white/[0.08] bg-[#13161C] px-3.5 py-2.5 text-xs leading-relaxed text-[#D5DAE2]">
                    <span className="font-semibold text-amber-300 mr-1.5">
                      เสียงพูดผู้รีวิวในวิดีโอ:
                    </span>
                    <span>&ldquo;{videoOutput.spokenScriptTh}&rdquo;</span>
                  </div>
                )}
              </div>
            )}

            {/* Empty Video Stage */}
            {!isRenderingVideo && !videoOutput && (
              <div className="py-14 px-6 text-center">
                <Film className="mx-auto h-9 w-9 text-[#6E7785]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-lg font-medium text-[#F3F5F8]">
                  พร้อมสร้างวิดีโอจากภาพของคุณทันที
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#949CA8]">
                  {chatActive ? 'ใช้พรอมต์กับรูปภาพในแชตภายนอก หรือเลือกสร้างคลิปบนเครื่องด้านล่าง' : 'สร้างวิดีโอจากภาพที่เลือกแล้วดาวน์โหลดเป็นไฟล์ MP4'}
                </p>
                <button
                  type="button"
                  onClick={onCreateVideo}
                  className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>{chatActive ? 'ขยับภาพบนเครื่อง' : 'สร้างวิดีโอทันที'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Prompt Error Banner (if Gemini prompt requested and failed) */}
          {promptErrorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
            >
              {promptErrorMessage}
            </div>
          )}

          {/* Optional AI Director Prompt Result Section */}
          {isGeneratingPrompt && (
            <div className="border-t border-white/[0.07] pt-5 space-y-4" aria-busy="true">
              <div className="h-4 w-48 animate-pulse rounded bg-white/[0.08]" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-white/[0.05]" />
            </div>
          )}

          {!isGeneratingPrompt && result && (
            <div className="border-t border-white/[0.07] pt-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#F3F5F8]">
                  🎬 Master English Prompt (สำหรับ Google Veo 3 / Google Vids)
                </h3>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onSaveResult}
                    disabled={isSavedCurrent}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#191E28] px-3 py-1.5 text-xs font-medium text-[#E6E9EF] transition-colors hover:bg-[#222836] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {isSavedCurrent ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        <span>บันทึกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>บันทึกเข้าคลัง</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy('prompt')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-400/20 whitespace-nowrap shrink-0"
                  >
                    {copiedMode === 'prompt' ? (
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
              </div>

              <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-4">
                <p className="text-sm leading-relaxed text-[#F3F5F8] select-all">
                  {result.masterPrompt}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#E6E9EF]">
                  📝 คำอธิบายมุมกล้อง (Director&apos;s Notes)
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#C4CBD6]">
                  {result.directorsNotes}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-4 sm:grid-cols-2">
                <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F3F5F8]">
                      Google AI Studio (Veo 3)
                    </span>
                    <a
                      href="https://aistudio.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void handleCopy('prompt')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
                    >
                      <span>คัดลอก &amp; เปิด</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F3F5F8]">
                      Google Vids / Gemini App
                    </span>
                    <a
                      href="https://gemini.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void handleCopy('prompt')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
                    >
                      <span>คัดลอก &amp; เปิด</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!isGeneratingPrompt && !result && (
            <div className="flex flex-col gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#949CA8]">
                ต้องการคำสั่ง Master English Prompt ไปใช้ใน Google Veo 3 หรือ Google Vids ด้วยไหม?
              </p>
              <button
                type="button"
                onClick={() => {
                  const options = document.querySelector<HTMLDetailsElement>('#prompt-options')
                  if (options) {
                    options.open = true
                    options.scrollIntoView({block: 'center'})
                    options.querySelector('select')?.focus({preventScroll: true})
                  }
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#191E28] px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>เปิดการตั้งค่าพรอมต์</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
