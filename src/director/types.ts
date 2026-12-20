export type FrameMode = 'single' | 'transition';

export type AspectRatio = '9:16' | '16:9';

export type ReviewerOption = 'none' | 'female' | 'male';

export type TargetEngine = 'Veo 3' | 'Google Vids' | 'Runway Gen-4' | 'Kling AI';

export type VisualStyleId =
  | 'cinematic'
  | 'commercial'
  | 'editorial'
  | 'documentary'
  | 'stylized';

export interface FrameInput {
  id: string;
  label: string;
  previewUrl: string;
  imagePath?: string;
  base64Data?: string;
  mimeType: string;
}

export interface DirectorResult {
  masterPrompt: string;
  directorsNotes: string;
  shotType: string;
  cameraMovement: string;
  lightingMood: string;
  pacingSummary: string;
}

export interface SavedPrompt {
  id: string;
  title: string;
  mode: FrameMode;
  aspectRatio: AspectRatio;
  durationSeconds: number;
  targetEngine: TargetEngine;
  visualStyle: VisualStyleId;
  reviewerOption?: ReviewerOption;
  thaiInstruction: string;
  result: DirectorResult;
  createdAt: string;
  thumbnailUrl?: string;
}

export interface SampleScene {
  id: string;
  title: string;
  subtitle: string;
  mode: FrameMode;
  aspectRatio: AspectRatio;
  durationSeconds: number;
  targetEngine: TargetEngine;
  visualStyle: VisualStyleId;
  reviewerOption?: ReviewerOption;
  thaiInstruction: string;
  frame1: FrameInput;
  frame2?: FrameInput;
}

export type AppView = 'studio' | 'library' | 'system' | 'guide';

export interface ProductBounds {
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;
  extractableObject?: boolean;
  tiltDeg?: number;
}

export interface CustomReviewerPose {
  mouthX: number;
  mouthY: number;
  mouthWidth: number;
  leftEyeX: number;
  leftEyeY: number;
  rightEyeX: number;
  rightEyeY: number;
  handGripX: number;
  handGripY: number;
  handScale: number;
}

export interface ReviewerSpeechResponse {
  scriptTh: string;
  audioBase64: string;
  mimeType: string;
  productSubject?: string;
  productBounds: ProductBounds;
  customReviewerPose?: CustomReviewerPose;
}

