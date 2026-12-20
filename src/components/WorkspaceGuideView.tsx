import { CheckSquare, ExternalLink, Square } from 'lucide-react';

interface WorkspaceGuideViewProps {
  completedSteps: string[];
  onToggleStep: (stepId: string) => void;
  onGoToStudio: () => void;
}

const SETUP_STEPS = [
  {
    id: 'step-1-login',
    title: '1. เข้าสู่ระบบ Google AI Studio ด้วยบัญชี Google Workspace',
    detail:
      'เปิด aistudio.google.com และล็อกอินด้วยบัญชี Google Workspace Business Standard เพื่อรับสิทธิ์ใช้งานฟรี',
  },
  {
    id: 'step-1-model',
    title: '2. สร้าง Prompt ใหม่และเลือกโมเดล Gemini Flash',
    detail:
      'กดปุ่ม Create new prompt และเลือกโมเดลฝั่งขวาเป็น Gemini Flash เพื่อให้คิด Prompt ได้รวดเร็วและฟรี',
  },
  {
    id: 'step-1-system',
    title: '3. วางชุดคำสั่ง System Instructions และกด Save',
    detail:
      'คัดลอกข้อความจากแท็บ System Prompt มาวางในช่อง System instructions แล้วกด Save ตั้งชื่อว่า AI Video Director',
  },
];

const WORKFLOW_CHANNELS = [
  {
    id: 'channel-a',
    title: 'ช่องทางที่ A · สร้างวิดีโอทันทีใน Google AI Studio (Veo 3)',
    steps: [
      'กดปุ่ม Create new แล้วเลือกโมเดลด้านขวาเป็น Veo 3 (หรือโมเดล Veo ล่าสุดที่มีให้เลือก)',
      'อัปโหลดภาพอ้างอิง 1 หรือ 2 ภาพ + วาง Master English Prompt ที่ได้จาก Director Studio',
      'เลือกสัดส่วน (9:16 หรือ 16:9) และความยาววิดีโอ แล้วกดสร้างวิดีโอตามโควตาบัญชี Workspace',
    ],
    ctaLabel: 'เปิด Google AI Studio',
    ctaHref: 'https://aistudio.google.com/',
  },
  {
    id: 'channel-b',
    title: 'ช่องทางที่ B · นำไปตัดต่อต่อใน Google Vids / แอป Gemini',
    steps: [
      'เปิด Google Vids หรือ gemini.google.com ด้วยบัญชี Google Workspace Business Standard',
      'นำภาพอ้างอิงพร้อม Master English Prompt ไปสร้างคลิปวิดีโอสั้นแต่ละฉาก',
      'เรียงต่อฉาก เพิ่มข้อความบรรยาย และส่งออกงานวิดีโอได้โดยไม่มีค่าใช้จ่ายเพิ่มเติม',
    ],
    ctaLabel: 'เปิด Gemini App',
    ctaHref: 'https://gemini.google.com/',
  },
];

export function WorkspaceGuideView({
  completedSteps,
  onToggleStep,
  onGoToStudio,
}: WorkspaceGuideViewProps) {
  return (
    <section aria-labelledby="guide-heading" className="mx-auto max-w-[1120px] px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-8">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            id="guide-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]"
          >
            คู่มือใช้งานร่วมกับ Google Workspace & Veo 3
          </h1>
          <p className="mt-1.5 text-sm text-[#949CA8]">
            ขั้นตอนที่ 1 ตั้งค่าบน AI Studio และขั้นตอนที่ 2 นำ Master English Prompt ไปสร้างวิดีโอฟรี
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToStudio}
          className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
        >
          กลับไปสร้าง Prompt
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#F3F5F8]">
            ขั้นตอนที่ 1 · ตั้งค่าใน Google AI Studio (ครั้งเดียว)
          </h2>
          <p className="mt-1 text-xs text-[#949CA8]">
            คลิกเพื่อเช็กลิสต์ความคืบหน้าของคุณ (บันทึกลงเบราว์เซอร์อัตโนมัติ)
          </p>

          <div className="mt-4 space-y-3">
            {SETUP_STEPS.map((step) => {
              const checked = completedSteps.includes(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-pressed={checked}
                  className="flex w-full items-start gap-3 rounded-xl border border-white/[0.08] bg-[#13161C] p-4 text-left transition-colors hover:border-white/[0.16]"
                >
                  {checked ? (
                    <CheckSquare
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#6E7785]"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <div
                      className={`text-sm font-medium ${
                        checked ? 'text-[#949CA8] line-through' : 'text-[#F3F5F8]'
                      }`}
                    >
                      {step.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#949CA8]">
                      {step.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-base font-semibold text-[#F3F5F8]">
            ขั้นตอนที่ 2 · นำ Master Prompt ไปสร้างวิดีโอฟรี
          </h2>

          {WORKFLOW_CHANNELS.map((channel) => (
            <div
              key={channel.id}
              className="rounded-xl border border-white/[0.08] bg-[#13161C] p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-display text-base font-semibold text-[#F3F5F8]">
                  {channel.title}
                </h3>
                <a
                  href={channel.ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#1A1F2A] px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0"
                >
                  <span>{channel.ctaLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <ol className="mt-4 space-y-2.5 text-sm text-[#C4CBD6]">
                {channel.steps.map((text, index) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-amber-400 pt-0.5">
                      0{index + 1}.
                    </span>
                    <span className="leading-relaxed">{text}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
