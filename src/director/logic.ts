import type {
  AspectRatio,
  DirectorResult,
  FrameMode,
  ReviewerOption,
  SampleScene,
  SavedPrompt,
  TargetEngine,
  VisualStyleId,
} from './types';

export const DEFAULT_SYSTEM_INSTRUCTION = `You are an elite AI Video Director & Prompt Engineer specializing in Image-to-Video AI models (such as Google Veo 3, Google Vids, Runway, and Kling AI).

Your mission: Analyze the user's uploaded image(s) (1 or 2 images) and their Thai instructions (including desired aspect ratio like 9:16 or 16:9, duration in seconds, and visual style), then generate a high-end, ready-to-use English Video Generation Prompt.

Rules & Behavior:
1. Image Analysis:
   - If 1 image is provided: Describe how the subject, lighting, and environment come to life smoothly within the specified duration.
   - If 2 images are provided: Treat Image 1 as the starting frame and Image 2 as the ending frame/target state, creating a seamless transition or camera movement connecting both images.
2. Technical Specs:
   - Tailor composition for Vertical (9:16) or Horizontal (16:9) as requested (default to 9:16 if not specified).
   - Pace the camera movement and action so it fits naturally within the requested duration (default to 5-8 seconds if not specified).
3. Output Format (Strictly follow this structure):
   - **🎬 Master English Prompt:** (Provide a single, descriptive paragraph in English containing subject action, camera movement like slow dolly/pan/tracking, lighting, atmosphere, and style keywords. Ready to copy & paste.)
   - **📝 คำอธิบายมุมกล้อง (Director's Notes):** (Briefly explain in Thai what camera movement and pacing were chosen and why.)`;

export const VISUAL_STYLES: Array<{
  id: VisualStyleId;
  labelTh: string;
  labelEn: string;
  keywords: string;
}> = [
  {
    id: 'cinematic',
    labelTh: 'ภาพยนตร์สมจริง',
    labelEn: 'Cinematic Realism',
    keywords: '35mm anamorphic lens, shallow depth of field, natural film grain, theatrical lighting',
  },
  {
    id: 'commercial',
    labelTh: 'โฆษณาสินค้าหรูหรา',
    labelEn: 'Luxury Commercial',
    keywords: 'macro studio lighting, crisp specular highlights, high-speed micro motion, commercial polish',
  },
  {
    id: 'editorial',
    labelTh: 'แฟชั่นและบิวตี้',
    labelEn: 'Moody Editorial',
    keywords: 'editorial fashion grading, directional window shadows, refined tactile textures',
  },
  {
    id: 'documentary',
    labelTh: 'สารคดีธรรมชาติ',
    labelEn: 'Natural Documentary',
    keywords: 'authentic handheld stability, organic atmospheric light, unhurried observational pacing',
  },
  {
    id: 'stylized',
    labelTh: 'แอนิเมชันและภาพวาด',
    labelEn: 'Stylized Motion',
    keywords: 'cohesive painterly motion, expressive lighting shifts, fluid frame-to-frame continuity',
  },
];

export const TARGET_ENGINES: Array<{
  id: TargetEngine;
  note: string;
}> = [
  { id: 'Veo 3', note: 'Google AI Studio · Recommended for Workspace' },
  { id: 'Google Vids', note: 'Workspace Storytelling & Timeline' },
  { id: 'Runway Gen-4', note: 'Camera Control & Motion Brush' },
  { id: 'Kling AI', note: 'Start/End Keyframe Morphing' },
];

export const DURATION_OPTIONS = [3, 5, 8, 10] as const;

export const REVIEWER_OPTIONS: Array<{
  id: ReviewerOption;
  labelTh: string;
  labelEn: string;
  promptDirectiveEn: string;
}> = [
  {
    id: 'none',
    labelTh: 'ขยับภาพ • ฟรี',
    labelEn: 'No Reviewer (Product/Scene Focus)',
    promptDirectiveEn:
      'Do NOT add a human reviewer or presenter; keep the focus strictly on the product/scene from the reference image(s).',
  },
  {
    id: 'female',
    labelTh: 'ผู้หญิงรีวิว',
    labelEn: 'Female Reviewer',
    promptDirectiveEn:
      'Include a natural, engaging Thai female presenter/reviewer physically holding the exact product from the reference image in her hand and speaking directly to the camera to explain its benefits (single cohesive shot, never a split-screen or side-by-side image comparison).',
  },
  {
    id: 'male',
    labelTh: 'ผู้ชายรีวิว',
    labelEn: 'Male Reviewer',
    promptDirectiveEn:
      'Include a natural, engaging Thai male presenter/reviewer physically holding the exact product from the reference image in his hand and speaking directly to the camera to explain its benefits (single cohesive shot, never a split-screen or side-by-side image comparison).',
  },
];

export const QUICK_THAI_PROMPTS: Array<{
  label: string;
  mode: FrameMode;
  text: string;
}> = [
  {
    label: 'ซูมเข้าสินค้า + ละอองน้ำ',
    mode: 'single',
    text: 'แนวตั้ง 9:16 ยาว 8 วินาที สไตล์ภาพยนตร์สมจริง อยากให้กล้องค่อยๆ ซูมเข้าไปที่สินค้า แล้วมีละอองน้ำกระเซ็นเบาๆ',
  },
  {
    label: 'โคจรกล้องรอบตัวแบบช้าๆ',
    mode: 'single',
    text: 'เคลื่อนกล้องโคจรรอบวัตถุอย่างนุ่มนวล เพิ่มแสงสะท้อนและฝุ่นละอองในอากาศบางๆ ให้ดูมีมิติและมีชีวิต',
  },
  {
    label: 'เปลี่ยนฉากเช้าสู่แสงเย็น (2 ภาพ)',
    mode: 'transition',
    text: 'แนวนอน 16:9 ยาว 8 วินาที แพนกล้องช้าๆ จากช่วงเช้าที่มีแสงธรรมชาติ ไปสู่ช่วงบ่ายแสงสีทองอุ่นๆ พร้อมไอร้อนลอยขึ้นจากเหยือกกาแฟ',
  },
  {
    label: 'ดอลลี่เชื่อมสองเฟรมต่อเนื่อง (2 ภาพ)',
    mode: 'transition',
    text: 'เชื่อมภาพแรกไปยังภาพที่สองด้วย Dolly-in ต่อเนื่องไม่สะดุด ปรับแสงและองค์ประกอบให้เปลี่ยนผ่านอย่างเป็นธรรมชาติ',
  },
];

export const SAMPLE_SCENES: SampleScene[] = [
  {
    id: 'sample-serum',
    title: 'Botanical Serum (1 Frame)',
    subtitle: '9:16 · 8s · Product Macro + Water Mist',
    mode: 'single',
    aspectRatio: '9:16',
    durationSeconds: 8,
    targetEngine: 'Veo 3',
    visualStyle: 'commercial',
    thaiInstruction:
      'แนวตั้ง 9:16 ยาว 8 วินาที สไตล์ภาพยนตร์สมจริง อยากให้กล้องค่อยๆ ซูมเข้าไปที่สินค้า แล้วมีละอองน้ำกระเซ็นเบาๆ',
    frame1: {
      id: 'sample-serum-f1',
      label: 'Botanical Serum Frame',
      previewUrl: '/src/assets/images/sample_serum_bottle_1796892984525.jpg',
      imagePath: '/src/assets/images/sample_serum_bottle_1796892984525.jpg',
      mimeType: 'image/jpeg',
    },
  },
  {
    id: 'sample-cafe-transition',
    title: 'Morning to Golden Hour (2 Frames)',
    subtitle: '16:9 · 8s · Start-to-End Lighting Transition',
    mode: 'transition',
    aspectRatio: '16:9',
    durationSeconds: 8,
    targetEngine: 'Veo 3',
    visualStyle: 'cinematic',
    thaiInstruction:
      'แนวนอน 16:9 ยาว 8 วินาที แพนกล้องช้าๆ จากช่วงเช้าที่มีแสงธรรมชาติ ไปสู่ช่วงบ่ายแสงสีทองอุ่นๆ พร้อมไอร้อนลอยขึ้นจากเหยือกกาแฟ',
    frame1: {
      id: 'sample-cafe-f1',
      label: 'Start Frame (Morning Pour)',
      previewUrl: '/src/assets/images/sample_cafe_morning_1796892983057.jpg',
      imagePath: '/src/assets/images/sample_cafe_morning_1796892983057.jpg',
      mimeType: 'image/jpeg',
    },
    frame2: {
      id: 'sample-cafe-f2',
      label: 'End Frame (Golden Hour)',
      previewUrl: '/src/assets/images/sample_cafe_golden_1796892983870.jpg',
      imagePath: '/src/assets/images/sample_cafe_golden_1796892983870.jpg',
      mimeType: 'image/jpeg',
    },
  },
];

export const SEEDED_LIBRARY: SavedPrompt[] = [
  {
    id: 'seed-serum-8s',
    title: 'Botanical Serum — Macro Push-In & Water Mist',
    mode: 'single',
    aspectRatio: '9:16',
    durationSeconds: 8,
    targetEngine: 'Veo 3',
    visualStyle: 'commercial',
    thaiInstruction:
      'แนวตั้ง 9:16 ยาว 8 วินาที สไตล์ภาพยนตร์สมจริง อยากให้กล้องค่อยๆ ซูมเข้าไปที่สินค้า แล้วมีละอองน้ำกระเซ็นเบาๆ',
    result: {
      masterPrompt:
        'A vertical 9:16 cinematic commercial sequence over 8 seconds. Beginning from a crisp medium close-up of the amber botanical serum bottle resting on wet dark slate, the camera executes an ultra-smooth slow dolly push-in toward the golden dropper cap and textured cream label. Delicate micro-droplets of cool mist gently drift and burst into slow-motion water splashes around the base of the glass, catching warm studio rim light and creating subtle specular highlights across the wet stone. Shallow depth of field, rich tactile contrast, shot on 85mm macro prime lens, photorealistic luxury skincare film aesthetic.',
      directorsNotes:
        'เลือกใช้การเคลื่อนกล้องแบบ Slow Dolly Push-In เข้าหาตัวขวดเซรั่มอย่างนุ่มนวลตลอด 8 วินาที เพื่อสร้างจุดโฟกัสที่ฉลากและหัวดรอปเปอร์ พร้อมเติมจังหวะละอองน้ำสโลว์โมชันช่วงกลางคลิปให้ตัดกับแสง Rim Light สีอุ่นบนพื้นหินสีเข้ม ทำให้สินค้าดูพรีเมียมและสดชื่นเหมาะกับวิดีโอแนวตั้ง 9:16',
      shotType: 'Medium Close-Up to Macro Detail',
      cameraMovement: 'Slow Dolly Push-In (0.5x gentle creep)',
      lightingMood: 'Warm Amber Rim Light on Wet Dark Slate',
      pacingSummary: '8s continuous build · Peak mist burst at 4.5s',
    },
    createdAt: '2026-12-09T14:20:00.000Z',
    thumbnailUrl: '/src/assets/images/sample_serum_bottle_1796892984525.jpg',
  },
  {
    id: 'seed-cafe-transition',
    title: 'Specialty Coffee Bar — Morning to Golden Hour',
    mode: 'transition',
    aspectRatio: '16:9',
    durationSeconds: 8,
    targetEngine: 'Veo 3',
    visualStyle: 'cinematic',
    thaiInstruction:
      'แนวนอน 16:9 ยาว 8 วินาที แพนกล้องช้าๆ จากช่วงเช้าที่มีแสงธรรมชาติ ไปสู่ช่วงบ่ายแสงสีทองอุ่นๆ พร้อมไอร้อนลอยขึ้นจากเหยือกกาแฟ',
    result: {
      masterPrompt:
        'A horizontal 16:9 widescreen cinematic time-transition spanning 8 seconds, seamlessly bridging the cool morning pour-over scene into the warm golden hour coffee counter. The camera glides in a subtle, continuous lateral tracking pan from left to right as crisp daylight shifts smoothly into low-angle amber afternoon sunbeams stretching across the concrete counter. Water finishes dripping through the ceramic pour-over into the glass server as delicate wisps of aromatic steam rise gracefully into the golden backlight, while the barista moves softly out of focus in the background. 35mm anamorphic cinema look, natural film grain, seamless start-to-end keyframe continuity.',
      directorsNotes:
        'ใช้การแพนกล้องด้านข้างแบบ Lateral Tracking Pan ช้าๆ เพื่อเชื่อมตำแหน่งเหยือกกาแฟจากเฟรมแรกสู่เฟรมที่สองอย่างเป็นธรรมชาติ โดยคุมจังหวะ 8 วินาทีให้แสงแดดค่อยๆ เปลี่ยนอุณหภูมิจากโทนเย็นยามเช้าเป็นแสงสีทองยามบ่าย พร้อมให้ไอร้อนลอยขึ้นรับแสง Backlight ในช่วงท้าย',
      shotType: 'Wide Editorial Counter Shot',
      cameraMovement: 'Smooth Lateral Tracking Pan (Left → Right)',
      lightingMood: 'Cool Morning Daylight → Warm Golden Backlight',
      pacingSummary: '8s gradual time-lapse shift · Steam reveal at 5s',
    },
    createdAt: '2026-12-08T09:45:00.000Z',
    thumbnailUrl: '/src/assets/images/sample_cafe_morning_1796892983057.jpg',
  },
];

export interface ValidationInput {
  mode: FrameMode;
  hasImage1: boolean;
  hasImage2: boolean;
  thaiInstruction: string;
}

export function validateDirectorInput(input: ValidationInput): {
  valid: boolean;
  error?: string;
} {
  if (!input.hasImage1) {
    return {
      valid: false,
      error: 'กรุณาอัปโหลดภาพอ้างอิงอย่างน้อย 1 ภาพ (เฟรมเริ่มต้น)',
    };
  }
  if (input.mode === 'transition' && !input.hasImage2) {
    return {
      valid: false,
      error: 'โหมด 2 ภาพต้องอัปโหลดภาพปลายทาง (End Frame) ให้ครบทั้ง 2 ช่อง',
    };
  }
  return { valid: true };
}

export function buildUserPromptPayload(params: {
  mode: FrameMode;
  aspectRatio: AspectRatio;
  durationSeconds: number;
  visualStyle: VisualStyleId;
  targetEngine: TargetEngine;
  reviewerOption?: ReviewerOption;
  thaiInstruction: string;
}): string {
  const styleMeta =
    VISUAL_STYLES.find((s) => s.id === params.visualStyle) ?? VISUAL_STYLES[0];
  const reviewerMeta =
    REVIEWER_OPTIONS.find((r) => r.id === (params.reviewerOption ?? 'none')) ??
    REVIEWER_OPTIONS[0];
  const frameModeDescription =
    params.mode === 'transition'
      ? '2 Images Provided (Image 1 = Starting Frame, Image 2 = Ending Frame / Target State)'
      : '1 Image Provided (Single Reference Frame to animate smoothly)';

  const instructionText = params.thaiInstruction.trim()
    ? params.thaiInstruction.trim()
    : '(ไม่ระบุคำสั่งเพิ่มเติม — ให้วิเคราะห์องค์ประกอบของภาพ แสง และวัตถุ แล้วออกแบบการเคลื่อนไหวของกล้องและบรรยากาศที่เหมาะสมที่สุดโดยอัตโนมัติตามสัดส่วน ความยาว และสไตล์ที่เลือก)';

  return [
    `Frame Mode: ${frameModeDescription}`,
    `Requested Aspect Ratio: ${params.aspectRatio}`,
    `Requested Duration: ${params.durationSeconds} seconds`,
    `Target Video Model: ${params.targetEngine}`,
    `Visual Style: ${styleMeta.labelEn} (${styleMeta.labelTh}) — ${styleMeta.keywords}`,
    `Reviewer / Presenter Option: ${reviewerMeta.labelEn} — ${reviewerMeta.promptDirectiveEn}`,
    `User Thai Instructions: ${instructionText}`,
  ].join('\n');
}

export function parseDirectorMarkdownOrJson(rawText: string): DirectorResult {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Partial<DirectorResult>;
      if (parsed.masterPrompt && parsed.directorsNotes) {
        return {
          masterPrompt: parsed.masterPrompt.trim(),
          directorsNotes: parsed.directorsNotes.trim(),
          shotType: parsed.shotType?.trim() || 'Cinematic Medium Shot',
          cameraMovement: parsed.cameraMovement?.trim() || 'Slow Smooth Push-In',
          lightingMood: parsed.lightingMood?.trim() || 'Natural Studio Contrast',
          pacingSummary: parsed.pacingSummary?.trim() || 'Smooth continuous pacing',
        };
      }
    } catch {
      // Fall through to markdown parser
    }
  }

  const promptMatch = trimmed.match(
    /(?:\*\*)?🎬\s*Master English Prompt:?(?:\*\*)?:?\s*([\s\S]*?)(?=(?:\*\*)?📝|$)/i
  );
  const notesMatch = trimmed.match(
    /(?:\*\*)?📝\s*คำอธิบายมุมกล้อง[^\n:]*?(?::\*\*|\*\*:|:)\s*([\s\S]*)$/i
  );

  const masterPrompt = promptMatch?.[1]?.trim() || trimmed;
  const directorsNotes =
    notesMatch?.[1]?.trim() ||
    'ปรับจังหวะการเคลื่อนกล้องและแสงให้สอดคล้องกับเฟรมอ้างอิงและระยะเวลาที่กำหนดอย่างเป็นธรรมชาติ';

  return {
    masterPrompt,
    directorsNotes,
    shotType: 'Cinematic Frame',
    cameraMovement: 'Controlled Camera Motion',
    lightingMood: 'Balanced Atmospheric Light',
    pacingSummary: 'Natural timing across duration',
  };
}

export function filterSavedPrompts(
  items: SavedPrompt[],
  filters: { query: string; aspectRatio: 'all' | AspectRatio }
): SavedPrompt[] {
  const normalizedQuery = filters.query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesRatio =
      filters.aspectRatio === 'all' || item.aspectRatio === filters.aspectRatio;
    if (!matchesRatio) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.thaiInstruction.toLowerCase().includes(normalizedQuery) ||
      item.result.masterPrompt.toLowerCase().includes(normalizedQuery) ||
      item.targetEngine.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function formatMasterPromptForClipboard(
  result: DirectorResult,
  options?: { includeNotes?: boolean; aspectRatio?: AspectRatio; durationSeconds?: number }
): string {
  if (!options?.includeNotes) {
    return result.masterPrompt;
  }
  const specLine =
    options.aspectRatio && options.durationSeconds
      ? `[Specs: ${options.aspectRatio} · ${options.durationSeconds}s]\n`
      : '';
  return `${specLine}${result.masterPrompt}\n\nDirector's Notes: ${result.directorsNotes}`;
}

export function getSpeechWordBudgetForDuration(durationSeconds: number): {
  minWords: number;
  maxWords: number;
  sentenceHint: string;
} {
  if (durationSeconds <= 3) {
    return {
      minWords: 5,
      maxWords: 10,
      sentenceHint: '1 short punchy sentence lasting ~2.5 seconds',
    };
  }
  if (durationSeconds <= 5) {
    return {
      minWords: 11,
      maxWords: 18,
      sentenceHint: '1-2 concise natural sentences lasting ~4.2 seconds',
    };
  }
  if (durationSeconds <= 8) {
    return {
      minWords: 20,
      maxWords: 30,
      sentenceHint: '2 engaging natural sentences lasting ~6.8 seconds',
    };
  }
  return {
    minWords: 28,
    maxWords: 40,
    sentenceHint: '2-3 natural conversational sentences lasting ~8.8 seconds',
  };
}

export function normalizeProductBounds(raw?: {
  xMin?: number;
  yMin?: number;
  xMax?: number;
  yMax?: number;
  extractableObject?: boolean;
  tiltDeg?: number;
}): {
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;
  extractableObject: boolean;
  tiltDeg: number;
} {
  const clamp01 = (v: number | undefined, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;

  let xMin = clamp01(raw?.xMin, 0.22);
  let yMin = clamp01(raw?.yMin, 0.12);
  let xMax = clamp01(raw?.xMax, 0.78);
  let yMax = clamp01(raw?.yMax, 0.86);

  if (xMax - xMin < 0.14) {
    xMin = 0.22;
    xMax = 0.78;
  }
  if (yMax - yMin < 0.14) {
    yMin = 0.12;
    yMax = 0.86;
  }

  const tilt =
    typeof raw?.tiltDeg === 'number' && Number.isFinite(raw.tiltDeg)
      ? Math.max(-15, Math.min(15, raw.tiltDeg))
      : 0;

  return {
    xMin,
    yMin,
    xMax,
    yMax,
    extractableObject: raw?.extractableObject ?? true,
    tiltDeg: tilt,
  };
}

