import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { config } from 'dotenv';
import 'dotenv/config';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { execFile } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const execFileAsync = promisify(execFile);
import {
  buildUserPromptPayload,
  DEFAULT_SYSTEM_INSTRUCTION,
  getSpeechWordBudgetForDuration,
  normalizeProductBounds,
  parseDirectorMarkdownOrJson,
  validateDirectorInput,
} from './src/director/logic.ts';
import type {
  AspectRatio,
  CustomReviewerPose,
  FrameMode,
  ProductBounds,
  ReviewerOption,
  TargetEngine,
  VisualStyleId,
} from './src/director/types.ts';

interface FramePayload {
  imagePath?: string;
  base64Data?: string;
  mimeType?: string;
}

interface DirectPromptBody {
  mode: FrameMode;
  aspectRatio: AspectRatio;
  durationSeconds: number;
  visualStyle: VisualStyleId;
  targetEngine: TargetEngine;
  reviewerOption?: ReviewerOption;
  thaiInstruction: string;
  systemInstruction?: string;
  frame1?: FramePayload;
  frame2?: FramePayload;
}

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_SAMPLE_DIR = path.resolve(process.cwd(), 'src/assets/images');

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getGeminiTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function resolveFrameInlinePart(frame: FramePayload): Promise<{
  inlineData: { mimeType: string; data: string };
}> {
  if (frame.base64Data && frame.mimeType) {
    const cleanBase64 = frame.base64Data.includes(',')
      ? frame.base64Data.split(',')[1] ?? ''
      : frame.base64Data;
    if (!cleanBase64) {
      throw new Error('Uploaded image data is empty.');
    }
    return {
      inlineData: {
        mimeType: frame.mimeType,
        data: cleanBase64,
      },
    };
  }

  if (frame.imagePath) {
    const filename = path.basename(frame.imagePath);
    const resolvedPath = path.resolve(ALLOWED_SAMPLE_DIR, filename);
    if (!resolvedPath.startsWith(ALLOWED_SAMPLE_DIR + path.sep)) {
      throw new Error('Invalid sample image path.');
    }
    const fileBytes = await fs.readFile(resolvedPath);
    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return {
      inlineData: {
        mimeType,
        data: fileBytes.toString('base64'),
      },
    };
  }

  throw new Error('Missing image data or path.');
}

const app = express();
export default app;
async function startServer() {
  if (!process.env.VERCEL) config({path: '.env.local'});
  const projectId = JSON.parse(process.env.VITE_FIREBASE_CONFIG || '{}').projectId;
  const verifier = getAuth(initializeApp({projectId}));
  app.use('/api', async (req,res,next) => {
    if (req.method === 'GET' && req.path === '/health') return next();
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    if (token && projectId) {
      try {
        const user = await verifier.verifyIdToken(token);
        if (user.email_verified && ['google.com', 'password'].includes(user.firebase.sign_in_provider)) return next();
      } catch { /* Reject invalid or expired sessions. */ }
    }
    res.status(401).json({error:'กรุณาเข้าสู่ระบบอีกครั้ง'});
  });
  app.use(express.json({ limit: '65mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post(
    '/api/convert-to-mp4',
    express.raw({ type: ['video/*', 'application/octet-stream'], limit: '60mb' }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'ไม่พบข้อมูลวิดีโอสำหรับแปลงเป็น MP4' });
      }

      const id = crypto.randomUUID();
      const inputPath = path.join(os.tmpdir(), `director-in-${id}.webm`);
      const outputPath = path.join(os.tmpdir(), `director-out-${id}.mp4`);

      try {
        await fs.writeFile(inputPath, req.body);
        await execFileAsync(
          ffmpeg.path,
          [
            '-y',
            '-i',
            inputPath,
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            '-an',
            outputPath,
          ],
          { timeout: 60000 }
        );

        const mp4Buffer = await fs.readFile(outputPath);
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Disposition', 'attachment; filename="genterman.mp4"');
        return res.send(mp4Buffer);
      } catch (err: unknown) {
        console.error('MP4 conversion failed:', err);
        return res.status(500).json({ error: 'ไม่สามารถแปลงไฟล์เป็น .mp4 ได้' });
      } finally {
        await Promise.allSettled([fs.unlink(inputPath), fs.unlink(outputPath)]);
      }
    }
  );

  app.post('/api/mux-mp4', async (req, res) => {
    const body = req.body as {
      videoBase64?: string;
      videoMimeType?: string;
      audioBase64?: string;
      targetDurationSeconds?: number;
      audioTempo?: number;
    };

    if (!body.videoBase64 || !body.audioBase64) {
      return res.status(400).json({ error: 'ข้อมูลวิดีโอหรือเสียงไม่ครบสำหรับสร้างไฟล์ .mp4' });
    }

    const id = crypto.randomUUID();
    const isWebm = (body.videoMimeType ?? '').toLowerCase().includes('webm');
    const videoPath = path.join(os.tmpdir(), `genterman-vid-${id}.${isWebm ? 'webm' : 'mp4'}`);
    const audioPath = path.join(os.tmpdir(), `genterman-aud-${id}.wav`);
    const outputPath = path.join(os.tmpdir(), `genterman-mux-${id}.mp4`);

    try {
      const cleanVideo = body.videoBase64.includes(',')
        ? body.videoBase64.split(',')[1] ?? ''
        : body.videoBase64;
      const cleanAudio = body.audioBase64.includes(',')
        ? body.audioBase64.split(',')[1] ?? ''
        : body.audioBase64;

      await fs.writeFile(videoPath, Buffer.from(cleanVideo, 'base64'));
      await fs.writeFile(audioPath, Buffer.from(cleanAudio, 'base64'));

      const durationSec = Math.max(1, Math.min(30, Number(body.targetDurationSeconds) || 5));
      const rawTempo = Number(body.audioTempo) || 1;
      const clampedTempo = Math.max(0.85, Math.min(1.45, rawTempo));
      const filterParts: string[] = [];
      if (Math.abs(clampedTempo - 1) > 0.02) {
        filterParts.push(`atempo=${clampedTempo.toFixed(3)}`);
      }
      filterParts.push(clampedTempo > 1.05 ? 'adelay=100|100' : 'adelay=180|180');
      filterParts.push(`apad=whole_dur=${durationSec.toFixed(2)}`);
      const audioFilter = `[1:a]${filterParts.join(',')}[a]`;

      await execFileAsync(
        ffmpeg.path,
        [
          '-y',
          '-i',
          videoPath,
          '-i',
          audioPath,
          '-filter_complex',
          audioFilter,
          '-map',
          '0:v:0',
          '-map',
          '[a]',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-t',
          durationSec.toFixed(2),
          '-movflags',
          '+faststart',
          outputPath,
        ],
        { timeout: 60000 }
      );

      const mp4Buffer = await fs.readFile(outputPath);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', 'attachment; filename="genterman.mp4"');
      return res.send(mp4Buffer);
    } catch (err: unknown) {
      console.error('MP4 audio mux failed:', err);
      return res.status(500).json({ error: 'ไม่สามารถรวมเสียงพูดเข้าไฟล์ .mp4 ได้' });
    } finally {
      await Promise.allSettled([
        fs.unlink(videoPath),
        fs.unlink(audioPath),
        fs.unlink(outputPath),
      ]);
    }
  });

  app.post('/api/reviewer-speech', async (req, res) => {
    try {
      const body = req.body as {
        reviewerOption?: ReviewerOption;
        durationSeconds?: number;
        thaiInstruction?: string;
        customSpeechScript?: string;
        frame1Label?: string;
        frame1?: FramePayload;
        frame2?: FramePayload;
        customReviewerImage?: string;
      };

      const reviewerOption =
        body.reviewerOption === 'male'
          ? 'male'
          : body.reviewerOption === 'female'
            ? 'female'
            : null;
      if (!reviewerOption) {
        return res.status(400).json({ error: 'กรุณาเลือกผู้หญิงรีวิวหรือผู้ชายรีวิว' });
      }
      if (!body.frame1 || (!body.frame1.base64Data && !body.frame1.imagePath)) {
        return res.status(400).json({ error: 'กรุณาอัปโหลดภาพสินค้าอย่างน้อย 1 ภาพ' });
      }

      const durationSeconds = Math.max(3, Math.min(15, Number(body.durationSeconds) || 5));
      const wordBudget = getSpeechWordBudgetForDuration(durationSeconds);
      const userScript =
        typeof body.customSpeechScript === 'string' ? body.customSpeechScript.trim() : '';
      const thaiInstruction =
        typeof body.thaiInstruction === 'string' ? body.thaiInstruction.trim() : '';
      const frameLabel =
        typeof body.frame1Label === 'string' ? body.frame1Label.trim() : '';

      const ttsAi = getGeminiTtsClient();

      const buildContextFallbackScript = (): string => {
        const isFemale = reviewerOption === 'female';
        const polite = isFemale ? 'ค่ะ' : 'ครับ';
        const politeFriendly = isFemale ? 'นะคะ' : 'นะครับ';
        const combined = `${frameLabel} ${thaiInstruction}`.toLowerCase();

        if (combined.includes('serum') || combined.includes('เซรั่ม')) {
          if (durationSeconds <= 3) {
            return `เซรั่มตัวนี้ใช้ดีมาก ผิวฉ่ำโกลว์สุดๆ ${polite}`;
          }
          if (durationSeconds <= 5) {
            return `เซรั่มบำรุงผิวขวดนี้เนื้อบางเบา ซึมไว ช่วยให้ผิวชุ่มชื้นและดูโกลว์ใสขึ้นมาก${polite}`;
          }
          return `ตัวนี้เลย${politeFriendly} เซรั่มบำรุงผิวสูตรเข้มข้นที่ลองใช้แล้วชอบมาก เนื้อซึมไวไม่เหนียวเหนอะหนะ ช่วยเติมความชุ่มชื้นให้ผิวดูอิ่มฟูและกระจ่างใสขึ้นจริงๆ ${polite}`;
        }

        if (combined.includes('coffee') || combined.includes('cafe') || combined.includes('กาแฟ')) {
          if (durationSeconds <= 3) {
            return `กาแฟแก้วนี้หอมละมุน ดื่มแล้วสดชื่นมาก${polite}`;
          }
          if (durationSeconds <= 5) {
            return `กาแฟแก้วนี้กลิ่นหอมเข้มข้น รสชาตินุ่มละมุนลงตัว ดื่มได้ทุกเช้าเลย${polite}`;
          }
          return `อยากแนะนำเมนูนี้เลย${politeFriendly} กลิ่นกาแฟคั่วสดหอมมาก รสชาตินุ่มลึกกลมกล่อม ยิ่งดื่มตอนเช้าคือสดชื่นสุดๆ ต้องลองเลย${polite}`;
        }

        if (thaiInstruction) {
          const clean = thaiInstruction.replace(/[\r\n]+/g, ' ').slice(0, 75);
          return `แนะนำตัวนี้เลย${politeFriendly} ${clean} คุณภาพดีน่าใช้มากๆ ${polite}`;
        }

        if (durationSeconds <= 3) {
          return `ตัวนี้ใช้ดีจริง อยากแนะนำเลย${polite}`;
        }
        if (durationSeconds <= 5) {
          return `สินค้าตัวนี้ดีไซน์สวย ใช้งานง่าย คุณภาพพรีเมียมเกินราคาจริงๆ ${polite}`;
        }
        return `วันนี้หยิบตัวนี้มารีวิวให้ดูกันเลย${politeFriendly} บอกเลยว่างานละเอียด ใช้งานสะดวกและคุณภาพคุ้มค่ามากๆ ใครกำลังมองหาอยู่แนะนำเลย${polite}`;
      };

      const ai = getGeminiClient();
      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];
      parts.push(await resolveFrameInlinePart(body.frame1));
      if (body.frame2 && (body.frame2.base64Data || body.frame2.imagePath)) {
        parts.push(await resolveFrameInlinePart(body.frame2));
      }

      let hasCustomReviewer = false;
      if (body.customReviewerImage && body.customReviewerImage.startsWith('data:image/')) {
        const match = body.customReviewerImage.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (match) {
          hasCustomReviewer = true;
          parts.push({
            inlineData: {
              mimeType: match[1],
              data: match[2],
            },
          });
        }
      }

      const genderLabel =
        reviewerOption === 'female'
          ? 'ผู้หญิงไทย (ใช้คำลงท้าย ค่ะ / นะคะ อย่างเป็นธรรมชาติ)'
          : 'ผู้ชายไทย (ใช้คำลงท้าย ครับ / นะครับ อย่างเป็นธรรมชาติ)';

      const analysisPrompt = [
        `Inspect Image 1 (the product/scene photo).`,
        `1. Identify the hero product in Image 1 and output its tight normalized bounding box (0.0 to 1.0): xMin, yMin, xMax, yMax, plus extractableObject (true if a distinct foreground product/bottle/cup/item can be isolated from its backdrop, false if it is an entire room/landscape) and tiltDeg (-12 to 12).`,
        userScript
          ? `2. Keep spokenScriptTh exactly as: "${userScript}"`
          : `2. Write a natural, enthusiastic spoken Thai product review script (spokenScriptTh) for a ${genderLabel} holding this exact product on camera and explaining what the product is and why it is great. Target ${wordBudget.minWords}-${wordBudget.maxWords} Thai words (${wordBudget.sentenceHint}) so it finishes comfortably in ${durationSeconds} seconds. Pure conversational spoken Thai ONLY (no emojis, no brackets, no hashtags, no stage directions).${
              thaiInstruction ? ` Incorporate these user talking points: "${thaiInstruction}"` : ''
            }`,
        hasCustomReviewer
          ? `3. The LAST attached image is a custom reviewer portrait. Output customReviewerPose normalized (0..1) coordinates for their mouthCenter (mouthX, mouthY, mouthWidth), eyes (leftEyeX, leftEyeY, rightEyeX, rightEyeY), and ideal hand/chest spot to hold the product (handGripX, handGripY, handScale ~0.24-0.32).`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      parts.push({ text: analysisPrompt });

      let parsedJson: {
        spokenScriptTh?: string;
        productSubject?: string;
        xMin?: number;
        yMin?: number;
        xMax?: number;
        yMax?: number;
        extractableObject?: boolean;
        tiltDeg?: number;
        mouthX?: number;
        mouthY?: number;
        mouthWidth?: number;
        leftEyeX?: number;
        leftEyeY?: number;
        rightEyeX?: number;
        rightEyeY?: number;
        handGripX?: number;
        handGripY?: number;
        handScale?: number;
      } = {};

      const visionSchema = {
        type: Type.OBJECT,
        properties: {
          spokenScriptTh: {
            type: Type.STRING,
            description: 'Natural Thai spoken product review monologue, pure spoken words only.',
          },
          productSubject: {
            type: Type.STRING,
            description: 'Short label of the product in Thai or English.',
          },
          xMin: { type: Type.NUMBER },
          yMin: { type: Type.NUMBER },
          xMax: { type: Type.NUMBER },
          yMax: { type: Type.NUMBER },
          extractableObject: { type: Type.BOOLEAN },
          tiltDeg: { type: Type.NUMBER },
          mouthX: { type: Type.NUMBER },
          mouthY: { type: Type.NUMBER },
          mouthWidth: { type: Type.NUMBER },
          leftEyeX: { type: Type.NUMBER },
          leftEyeY: { type: Type.NUMBER },
          rightEyeX: { type: Type.NUMBER },
          rightEyeY: { type: Type.NUMBER },
          handGripX: { type: Type.NUMBER },
          handGripY: { type: Type.NUMBER },
          handScale: { type: Type.NUMBER },
        },
        required: ['spokenScriptTh', 'productSubject', 'xMin', 'yMin', 'xMax', 'yMax'],
      };

      const candidateModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
      for (const modelName of candidateModels) {
        try {
          const analysisResponse = await ai.models.generateContent({
            model: modelName,
            contents: { parts },
            config: {
              ...(modelName === 'gemini-4-hydrogen'
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema: visionSchema,
            },
          });
          parsedJson = JSON.parse((analysisResponse.text ?? '{}').trim());
          break;
        } catch (visionErr: unknown) {
          console.warn(`Vision script model ${modelName} unavailable:`, visionErr instanceof Error ? visionErr.message : visionErr);
        }
      }

      const finalScript =
        userScript || parsedJson.spokenScriptTh?.trim() || buildContextFallbackScript();

      const productBounds: ProductBounds = normalizeProductBounds({
        xMin: parsedJson.xMin ?? 0.14,
        yMin: parsedJson.yMin ?? 0.08,
        xMax: parsedJson.xMax ?? 0.86,
        yMax: parsedJson.yMax ?? 0.9,
        extractableObject: parsedJson.extractableObject ?? true,
        tiltDeg: parsedJson.tiltDeg ?? 0,
      });

      let customReviewerPose: CustomReviewerPose | undefined;
      if (
        hasCustomReviewer &&
        typeof parsedJson.mouthX === 'number' &&
        typeof parsedJson.mouthY === 'number' &&
        typeof parsedJson.handGripX === 'number' &&
        typeof parsedJson.handGripY === 'number'
      ) {
        const c01 = (v: number | undefined, fb: number) =>
          typeof v === 'number' && Number.isFinite(v) ? Math.max(0.05, Math.min(0.95, v)) : fb;
        customReviewerPose = {
          mouthX: c01(parsedJson.mouthX, 0.5),
          mouthY: c01(parsedJson.mouthY, 0.4),
          mouthWidth: c01(parsedJson.mouthWidth, 0.1),
          leftEyeX: c01(parsedJson.leftEyeX, 0.44),
          leftEyeY: c01(parsedJson.leftEyeY, 0.31),
          rightEyeX: c01(parsedJson.rightEyeX, 0.56),
          rightEyeY: c01(parsedJson.rightEyeY, 0.31),
          handGripX: c01(parsedJson.handGripX, 0.55),
          handGripY: c01(parsedJson.handGripY, 0.65),
          handScale: Math.max(0.18, Math.min(0.4, parsedJson.handScale ?? 0.27)),
        };
      }

      const voiceName = reviewerOption === 'female' ? 'Kore' : 'Charon';
      const voiceStyle =
        reviewerOption === 'female'
          ? 'Warm, friendly, natural Thai female creator enthusiastically reviewing a product she is holding on camera'
          : 'Warm, confident, friendly Thai male creator naturally reviewing a product he is holding on camera';

      const ttsResponse = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: finalScript,
                speechMetadata: {
                  style: voiceStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const audioBase64 =
        ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      const audioMime =
        ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType ?? 'audio/wav';

      if (!audioBase64) {
        return res.status(502).json({
          error: 'ไม่สามารถสร้างเสียงพูดผู้รีวิวได้ กรุณาลองใหม่อีกครั้ง',
        });
      }

      return res.json({
        scriptTh: finalScript,
        audioBase64,
        mimeType: audioMime,
        productSubject: parsedJson.productSubject ?? '',
        productBounds,
        customReviewerPose,
      });
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : 'Unexpected server error generating reviewer speech.';
      console.error('Reviewer speech error:', err);

      if (rawMessage.includes('GEMINI_API_KEY') || rawMessage.includes('PERMISSION_DENIED')) {
        return res.status(500).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY หรือสิทธิ์ไม่ถูกต้อง กรุณาตรวจสอบใน Settings > Secrets',
        });
      }
      if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        return res.status(429).json({
          error: 'ขณะนี้มีการใช้งานเกินโควตาชั่วคราว (429) กรุณารอสักครู่แล้วกดลองใหม่อีกครั้ง',
        });
      }
      if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
        return res.status(503).json({
          error: 'ขณะนี้โมเดล Gemini มีผู้ใช้งานจำนวนมากชั่วคราว (503) กรุณากดลองใหม่อีกครั้ง',
        });
      }

      return res.status(500).json({ error: rawMessage });
    }
  });

  app.post('/api/direct-prompt', async (req, res) => {
    try {
      const body = req.body as Partial<DirectPromptBody>;
      const mode: FrameMode = body.mode === 'transition' ? 'transition' : 'single';
      const aspectRatio: AspectRatio = body.aspectRatio === '16:9' ? '16:9' : '9:16';
      const durationSeconds = Number(body.durationSeconds) || 8;
      const visualStyle: VisualStyleId = body.visualStyle || 'cinematic';
      const targetEngine: TargetEngine = body.targetEngine || 'Veo 3';
      const reviewerOption: ReviewerOption =
        body.reviewerOption === 'female' || body.reviewerOption === 'male'
          ? body.reviewerOption
          : 'none';
      const thaiInstruction = typeof body.thaiInstruction === 'string' ? body.thaiInstruction : '';

      const validation = validateDirectorInput({
        mode,
        hasImage1: Boolean(body.frame1 && (body.frame1.base64Data || body.frame1.imagePath)),
        hasImage2: Boolean(body.frame2 && (body.frame2.base64Data || body.frame2.imagePath)),
        thaiInstruction,
      });

      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const ai = getGeminiClient();
      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (body.frame1) {
        parts.push(await resolveFrameInlinePart(body.frame1));
      }
      if (mode === 'transition' && body.frame2) {
        parts.push(await resolveFrameInlinePart(body.frame2));
      }

      const userPromptText = buildUserPromptPayload({
        mode,
        aspectRatio,
        durationSeconds,
        visualStyle,
        targetEngine,
        reviewerOption,
        thaiInstruction,
      });
      parts.push({ text: userPromptText });

      const activeSystemInstruction =
        typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
          ? body.systemInstruction.trim()
          : DEFAULT_SYSTEM_INSTRUCTION;

      const callModel = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: `${activeSystemInstruction}\n\nRespond strictly as JSON matching the schema with: masterPrompt (single rich English paragraph ready to copy-paste), directorsNotes (Thai explanation of camera movement & pacing), shotType, cameraMovement, lightingMood, and pacingSummary.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                masterPrompt: {
                  type: Type.STRING,
                  description:
                    'A single descriptive paragraph in English containing subject action, camera movement, lighting, atmosphere, and style keywords ready to copy and paste.',
                },
                directorsNotes: {
                  type: Type.STRING,
                  description:
                    'Concise explanation in Thai of what camera movement, lighting, and pacing were chosen and why.',
                },
                shotType: {
                  type: Type.STRING,
                  description: 'Short framing label, e.g. Medium Close-Up to Macro.',
                },
                cameraMovement: {
                  type: Type.STRING,
                  description: 'Concise camera motion label, e.g. Slow Dolly Push-In.',
                },
                lightingMood: {
                  type: Type.STRING,
                  description: 'Short lighting and atmosphere summary.',
                },
                pacingSummary: {
                  type: Type.STRING,
                  description: 'Concise timing beat summary matching the duration.',
                },
              },
              required: [
                'masterPrompt',
                'directorsNotes',
                'shotType',
                'cameraMovement',
                'lightingMood',
                'pacingSummary',
              ],
            },
          },
        });

      let response;
      const retryDelays = [600];
      for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
        try {
          response = await callModel();
          break;
        } catch (err: unknown) {
          const rawMsg = err instanceof Error ? err.message : String(err);
          const isTransient =
            rawMsg.includes('503') ||
            rawMsg.includes('UNAVAILABLE') ||
            rawMsg.includes('429') ||
            rawMsg.includes('RESOURCE_EXHAUSTED');
          if (isTransient && attempt < retryDelays.length) {
            await new Promise((r) => setTimeout(r, retryDelays[attempt]));
            continue;
          }
          throw err;
        }
      }

      const rawText = response?.text;
      if (!rawText) {
        return res.status(502).json({
          error: 'โมเดลไม่ส่งข้อความตอบกลับ กรุณาลองใหม่อีกครั้ง',
        });
      }

      const parsed = parseDirectorMarkdownOrJson(rawText);
      return res.json({ result: parsed });
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : 'Unexpected server error while directing prompt.';

      if (rawMessage.includes('GEMINI_API_KEY') || rawMessage.includes('PERMISSION_DENIED')) {
        return res.status(500).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY หรือสิทธิ์ไม่ถูกต้อง กรุณาตรวจสอบใน Settings > Secrets',
        });
      }
      if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        return res.status(429).json({
          error: 'ขณะนี้มีการใช้งานเกินโควตาชั่วคราว (429) กรุณารอสักครู่แล้วกดลองใหม่อีกครั้ง',
        });
      }
      if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
        return res.status(503).json({
          error: 'ขณะนี้โมเดล Gemini มีผู้ใช้งานจำนวนมากชั่วคราว (503) กรุณากดลองใหม่อีกครั้งในอีกสักครู่',
        });
      }

      return res.status(500).json({ error: rawMessage });
    }
  });

  if (process.env.VERCEL) return;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Video Director server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
