import {studioFetch} from './services/studioFetch';
import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { DirectorStudio } from './components/DirectorStudio';
import { PromptLibraryView } from './components/PromptLibraryView';
import { SystemPromptView } from './components/SystemPromptView';
import { TopNav } from './components/TopNav';
import { WorkspaceGuideView } from './components/WorkspaceGuideView';
import { WorkspaceModal, type WorkspaceTab } from './components/WorkspaceModal';
import {
  DEFAULT_SYSTEM_INSTRUCTION,
  SAMPLE_SCENES,
  SEEDED_LIBRARY,
  validateDirectorInput,
} from './director/logic';
import type {
  AppView,
  AspectRatio,
  DirectorResult,
  FrameInput,
  FrameMode,
  ReviewerOption,
  ReviewerSpeechResponse,
  SampleScene,
  SavedPrompt,
  TargetEngine,
  VisualStyleId,
} from './director/types';
import {
  buildMp4DownloadFilename,
  renderAnimatedVideoBlob,
  type AtmosphereEffectId,
  type CameraMotionId,
  type RenderedVideoOutput,
} from './director/videoEngine';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  downloadDriveFileAsFile,
  openGoogleImagePicker,
  uploadMp4ToGoogleDrive,
} from './services/googleWorkspace';
import type { DriveFileSummary } from './services/workspaceUtils';

const LIBRARY_STORAGE_KEY = 'ai_video_director_library_v1';
const GUIDE_STORAGE_KEY = 'ai_video_director_guide_steps_v1';

function readFileAsDataUrl(file: File): Promise<{ base64Data: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve({
          base64Data: reader.result,
          mimeType: file.type || 'image/jpeg',
        });
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadInitialLibrary(uid:string): SavedPrompt[] {
  try {
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY + ':' + uid);
    if (!raw) return SEEDED_LIBRARY;
    const parsed = JSON.parse(raw) as SavedPrompt[];
    return Array.isArray(parsed) ? parsed : SEEDED_LIBRARY;
  } catch {
    return SEEDED_LIBRARY;
  }
}

function loadInitialGuideSteps(uid:string): string[] {
  try {
    const raw = localStorage.getItem(GUIDE_STORAGE_KEY + ':' + uid);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App({uid}: {uid:string}) {
  const defaultSample = SAMPLE_SCENES[0];

  const [activeView, setActiveView] = useState<AppView>('studio');
  const [mode, setMode] = useState<FrameMode>(defaultSample.mode);
  const [frame1, setFrame1] = useState<FrameInput | null>(defaultSample.frame1);
  const [frame2, setFrame2] = useState<FrameInput | null>(defaultSample.frame2 ?? null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(defaultSample.aspectRatio);
  const [durationSeconds, setDurationSeconds] = useState<number>(8);
  const [visualStyle, setVisualStyle] = useState<VisualStyleId>(defaultSample.visualStyle);
  const [targetEngine, setTargetEngine] = useState<TargetEngine>(defaultSample.targetEngine);
  const [reviewerOption, setReviewerOption] = useState<ReviewerOption>('none');
  const [customReviewerImage, setCustomReviewerImage] = useState<string | null>(null);
  const [reviewerSpeechScript, setReviewerSpeechScript] = useState<string>('');
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [cameraMotion, setCameraMotion] = useState<CameraMotionId>('dolly-in');
  const [atmosphere, setAtmosphere] = useState<AtmosphereEffectId>('mist-glow');
  const [thaiInstruction, setThaiInstruction] = useState<string>('');
  const [systemInstruction, setSystemInstruction] = useState<string>(DEFAULT_SYSTEM_INSTRUCTION);

  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoRenderStage, setVideoRenderStage] = useState<string>('');
  const [videoOutput, setVideoOutput] = useState<RenderedVideoOutput | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);

  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [promptErrorMessage, setPromptErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<DirectorResult | null>(null);
  const [isSavedCurrent, setIsSavedCurrent] = useState(false);

  const [savedLibrary, setSavedLibrary] = useState<SavedPrompt[]>(()=>loadInitialLibrary(uid));
  const [completedGuideSteps, setCompletedGuideSteps] =
    useState<string[]>(()=>loadInitialGuideSteps(uid));

  // Google Workspace Auth & Modal state
  const [needsWorkspaceAuth, setNeedsWorkspaceAuth] = useState(true);
  const [workspaceUser, setWorkspaceUser] = useState<User | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(() => getAccessToken());
  const [isSigningInWorkspace, setIsSigningInWorkspace] = useState(false);
  const [workspaceAuthError, setWorkspaceAuthError] = useState<string | null>(null);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [workspaceModalTab, setWorkspaceModalTab] = useState<WorkspaceTab>('drive');
  const [uploadedDriveVideo, setUploadedDriveVideo] = useState<DriveFileSummary | null>(null);
  const [isQuickUploadingToDrive, setIsQuickUploadingToDrive] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setWorkspaceUser(user);
        setWorkspaceToken(token);
        setNeedsWorkspaceAuth(false);
      },
      (user) => {
        setWorkspaceUser(user);
        setWorkspaceToken(null);
        setNeedsWorkspaceAuth(true);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LIBRARY_STORAGE_KEY + ':' + uid, JSON.stringify(savedLibrary));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLibrary]);

  useEffect(() => {
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY + ':' + uid, JSON.stringify(completedGuideSteps));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedGuideSteps]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView]);

  useEffect(() => {
    return () => {
      videoAbortRef.current?.abort();
      if (videoOutput?.videoUrl) {
        URL.revokeObjectURL(videoOutput.videoUrl);
      }
    };
  }, [videoOutput]);

  const clearVideoOutput = () => {
    videoAbortRef.current?.abort();
    setIsRenderingVideo(false);
    setVideoProgress(0);
    setVideoOutput((prev) => {
      if (prev?.videoUrl) URL.revokeObjectURL(prev.videoUrl);
      return null;
    });
    setVideoError(null);
  };

  const handleUploadFrame = async (slot: 1 | 2, file: File) => {
    try {
      const { base64Data, mimeType } = await readFileAsDataUrl(file);
      const nextFrame: FrameInput = {
        id: `upload-${slot}-${Date.now()}`,
        label: file.name,
        previewUrl: base64Data,
        base64Data,
        mimeType,
      };
      if (slot === 1) {
        setFrame1(nextFrame);
      } else {
        setFrame2(nextFrame);
      }
      setVideoError(null);
      setPromptErrorMessage(null);
    } catch {
      setVideoError('ไม่สามารถอ่านไฟล์รูปภาพได้ กรุณาลองไฟล์ PNG หรือ JPG อื่น');
    }
  };

  const handleUploadCustomReviewer = async (file: File) => {
    try {
      const { base64Data } = await readFileAsDataUrl(file);
      setCustomReviewerImage(base64Data);
      setVideoError(null);
    } catch {
      setVideoError('ไม่สามารถอ่านไฟล์ภาพผู้รีวิวได้ กรุณาลองไฟล์ PNG หรือ JPG อื่น');
    }
  };

  const handleWorkspaceSignIn = async (): Promise<string | null> => {
    setIsSigningInWorkspace(true);
    setWorkspaceAuthError(null);
    try {
      const result = await googleSignIn();
      setWorkspaceUser(result.user);
      setWorkspaceToken(result.accessToken);
      setNeedsWorkspaceAuth(false);
      return result.accessToken;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'ไม่สามารถเข้าสู่ระบบ Google ได้ กรุณาลองใหม่อีกครั้ง';
      setWorkspaceAuthError(msg);
      return null;
    } finally {
      setIsSigningInWorkspace(false);
    }
  };

  const handleWorkspaceSignOut = async () => {
    await logout();
    setWorkspaceUser(null);
    setWorkspaceToken(null);
    setNeedsWorkspaceAuth(true);
    setUploadedDriveVideo(null);
  };

  const handleImportDriveImage = (
    target: 'frame1' | 'frame2' | 'reviewer',
    file: File
  ) => {
    if (target === 'frame1') {
      void handleUploadFrame(1, file);
    } else if (target === 'frame2') {
      setMode('transition');
      void handleUploadFrame(2, file);
    } else {
      void handleUploadCustomReviewer(file);
    }
  };

  const handlePickFromDrive = async (target: 'frame1' | 'frame2' | 'reviewer') => {
    setVideoError(null);
    let token = workspaceToken;
    if (!token) {
      token = await handleWorkspaceSignIn();
    }
    if (!token) {
      setWorkspaceModalTab('drive');
      setWorkspaceModalOpen(true);
      return;
    }

    try {
      const picked = await openGoogleImagePicker(token);
      if (!picked) return;
      const file = await downloadDriveFileAsFile(token, picked.id, picked.name, picked.mimeType);
      handleImportDriveImage(target, file);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'ไม่สามารถเปิด Google Picker ได้ กรุณาลองใหม่'
      );
    }
  };

  const handleQuickUploadVideoToDrive = async () => {
    if (!videoOutput) return;
    setVideoError(null);
    let token = workspaceToken;
    if (!token) {
      token = await handleWorkspaceSignIn();
    }
    if (!token) {
      setWorkspaceModalTab('drive');
      setWorkspaceModalOpen(true);
      return;
    }

    setIsQuickUploadingToDrive(true);
    try {
      const fileName = buildMp4DownloadFilename(aspectRatio, videoOutput.durationSeconds);
      const videoBlob = await fetch(videoOutput.videoUrl).then((r) => r.blob());
      const uploaded = await uploadMp4ToGoogleDrive(token, videoBlob, fileName);
      setUploadedDriveVideo(uploaded);
      setWorkspaceModalTab('drive');
      setWorkspaceModalOpen(true);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกวิดีโอลง Google Drive ได้'
      );
    } finally {
      setIsQuickUploadingToDrive(false);
    }
  };

  const handleLoadSample = (scene: SampleScene) => {
    clearVideoOutput();
    setMode(scene.mode);
    setFrame1(scene.frame1);
    setFrame2(scene.frame2 ?? null);
    setAspectRatio(scene.aspectRatio);
    setDurationSeconds(8);
    setVisualStyle(scene.visualStyle);
    setTargetEngine(scene.targetEngine);
    setReviewerOption(scene.reviewerOption ?? 'none');
    setCameraMotion(scene.mode === 'transition' ? 'transition' : 'dolly-in');
    setAtmosphere(scene.mode === 'transition' ? 'cinema-warm' : 'mist-glow');
    setThaiInstruction(scene.thaiInstruction);
    setPromptErrorMessage(null);
    setResult(null);
    setIsSavedCurrent(false);
    setActiveView('studio');
  };

  const handleResetSession = () => {
    clearVideoOutput();
    setMode('single');
    setFrame1(null);
    setFrame2(null);
    setAspectRatio('9:16');
    setDurationSeconds(8);
    setVisualStyle('cinematic');
    setTargetEngine('Veo 3');
    setReviewerOption('none');
    setCustomReviewerImage(null);
    setReviewerSpeechScript('');
    setShowSubtitles(true);
    setCameraMotion('dolly-in');
    setAtmosphere('mist-glow');
    setThaiInstruction('');
    setResult(null);
    setPromptErrorMessage(null);
    setIsSavedCurrent(false);
    setActiveView('studio');
  };

  const handleCreateVideo = async () => {
    const validation = validateDirectorInput({
      mode,
      hasImage1: Boolean(frame1),
      hasImage2: Boolean(frame2),
      thaiInstruction,
    });

    if (!validation.valid || !frame1) {
      setVideoError(validation.error ?? 'กรุณาเลือกภาพก่อนสร้างวิดีโอ');
      return;
    }

    videoAbortRef.current?.abort();
    const controller = new AbortController();
    videoAbortRef.current = controller;

    setVideoError(null);
    setVideoProgress(0);
    setVideoRenderStage('');
    setIsRenderingVideo(true);

    try {
      let speechData:
        | {
            scriptTh: string;
            audioBase64: string;
            productBounds: ReviewerSpeechResponse['productBounds'];
            customReviewerPose?: ReviewerSpeechResponse['customReviewerPose'];
          }
        | undefined;

      if (reviewerOption !== 'none') {
        setVideoRenderStage('กำลังวิเคราะห์สินค้าและสร้างเสียงพูดรีวิวภาษาไทย...');
        const speechRes = await studioFetch('/api/reviewer-speech', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            reviewerOption,
            durationSeconds,
            thaiInstruction,
            customSpeechScript: reviewerSpeechScript,
            frame1Label: frame1.label,
            customReviewerImage: customReviewerImage ?? undefined,
            frame1: {
              imagePath: frame1.imagePath,
              base64Data: frame1.base64Data,
              mimeType: frame1.mimeType,
            },
            frame2:
              mode === 'transition' && frame2
                ? {
                    imagePath: frame2.imagePath,
                    base64Data: frame2.base64Data,
                    mimeType: frame2.mimeType,
                  }
                : undefined,
          }),
        });

        const speechPayload = (await speechRes.json()) as Partial<ReviewerSpeechResponse> & {
          error?: string;
        };

        if (!speechRes.ok || !speechPayload.audioBase64 || !speechPayload.scriptTh) {
          throw new Error(
            speechPayload.error ||
              'ไม่สามารถสร้างเสียงพูดผู้รีวิวได้ กรุณาลองใหม่อีกครั้ง'
          );
        }

        speechData = {
          scriptTh: speechPayload.scriptTh,
          audioBase64: speechPayload.audioBase64,
          productBounds: speechPayload.productBounds ?? {
            xMin: 0.22,
            yMin: 0.12,
            xMax: 0.78,
            yMax: 0.86,
          },
          customReviewerPose: speechPayload.customReviewerPose,
        };
      }

      const output = await renderAnimatedVideoBlob({
        image1Url: frame1.previewUrl,
        image2Url: mode === 'transition' && frame2 ? frame2.previewUrl : undefined,
        reviewerImageUrl:
          reviewerOption !== 'none' ? (customReviewerImage ?? undefined) : undefined,
        speechData,
        options: {
          aspectRatio,
          durationSeconds,
          mode,
          motion: mode === 'transition' ? 'transition' : cameraMotion,
          atmosphere,
          reviewer: reviewerOption,
          showSubtitles,
        },
        previewCanvas: previewCanvasRef.current,
        onProgress: (p) => setVideoProgress(p),
        onStageChange: (stageLabel) => setVideoRenderStage(stageLabel),
        signal: controller.signal,
      });

      setVideoOutput((prev) => {
        if (prev?.videoUrl) URL.revokeObjectURL(prev.videoUrl);
        return output;
      });
    } catch (err: unknown) {
      if (
        (err instanceof Error && (err.message === 'ABORTED' || err.name === 'AbortError')) ||
        controller.signal.aborted
      ) {
        return;
      }
      setVideoError(
        err instanceof Error ? err.message : 'ไม่สามารถสร้างวิดีโอได้ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setIsRenderingVideo(false);
      setVideoRenderStage('');
    }
  };

  const handleCancelVideo = () => {
    videoAbortRef.current?.abort();
    setIsRenderingVideo(false);
    setVideoProgress(0);
    setVideoRenderStage('');
  };

  const handleGeneratePrompt = async () => {
    const validation = validateDirectorInput({
      mode,
      hasImage1: Boolean(frame1),
      hasImage2: Boolean(frame2),
      thaiInstruction,
    });

    if (!validation.valid) {
      setPromptErrorMessage(validation.error ?? 'ข้อมูลไม่ครบถ้วน');
      return;
    }

    setPromptErrorMessage(null);
    setIsGeneratingPrompt(true);
    setIsSavedCurrent(false);

    try {
      const response = await studioFetch('/api/direct-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          aspectRatio,
          durationSeconds,
          visualStyle,
          targetEngine,
          reviewerOption,
          thaiInstruction,
          systemInstruction,
          frame1: frame1
            ? {
                imagePath: frame1.imagePath,
                base64Data: frame1.base64Data,
                mimeType: frame1.mimeType,
              }
            : undefined,
          frame2:
            mode === 'transition' && frame2
              ? {
                  imagePath: frame2.imagePath,
                  base64Data: frame2.base64Data,
                  mimeType: frame2.mimeType,
                }
              : undefined,
        }),
      });

      const payload = (await response.json()) as {
        result?: DirectorResult;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        setPromptErrorMessage(
          payload.error || 'เกิดข้อผิดพลาดในการเรียกใช้ Gemini API กรุณาลองใหม่อีกครั้ง'
        );
        return;
      }

      setResult(payload.result);
    } catch {
      setPromptErrorMessage('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่อและลองใหม่');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleSaveResult = () => {
    if (!result || isSavedCurrent) return;
    const titleSnippet =
      thaiInstruction.trim().slice(0, 42) +
      (thaiInstruction.trim().length > 42 ? '…' : '');
    const newItem: SavedPrompt = {
      id: `prompt-${Date.now()}`,
      title: titleSnippet || `${result.cameraMovement} · ${aspectRatio}`,
      mode,
      aspectRatio,
      durationSeconds,
      targetEngine,
      visualStyle,
      reviewerOption,
      thaiInstruction,
      result,
      createdAt: new Date().toISOString(),
      thumbnailUrl: frame1?.imagePath || frame1?.previewUrl,
    };
    setSavedLibrary((prev) => [newItem, ...prev]);
    setIsSavedCurrent(true);
  };

  const handleLoadFromLibrary = (item: SavedPrompt) => {
    clearVideoOutput();
    setMode(item.mode);
    setAspectRatio(item.aspectRatio);
    setDurationSeconds(item.durationSeconds);
    setTargetEngine(item.targetEngine);
    setVisualStyle(item.visualStyle);
    setReviewerOption(item.reviewerOption ?? 'none');
    setCameraMotion(item.mode === 'transition' ? 'transition' : 'dolly-in');
    setThaiInstruction(item.thaiInstruction);
    setResult(item.result);
    setIsSavedCurrent(true);
    setPromptErrorMessage(null);
    if (item.thumbnailUrl) {
      setFrame1({
        id: `lib-${item.id}`,
        label: item.title,
        previewUrl: item.thumbnailUrl,
        imagePath: item.thumbnailUrl.startsWith('/src/assets/images/')
          ? item.thumbnailUrl
          : undefined,
        mimeType: 'image/jpeg',
      });
    }
    setActiveView('studio');
  };

  const handleDeleteFromLibrary = (id: string) => {
    setSavedLibrary((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleGuideStep = (stepId: string) => {
    setCompletedGuideSteps((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#E6E9EF]">
      <TopNav
        activeView={activeView}
        onSelectView={setActiveView}
        onResetSession={handleResetSession}
        savedCount={savedLibrary.length}
        isWorkspaceConnected={Boolean(workspaceToken && !needsWorkspaceAuth)}
        onOpenWorkspace={() => {
          setWorkspaceModalTab('drive');
          setWorkspaceModalOpen(true);
        }}
      />

      {activeView === 'studio' && (
        <DirectorStudio
          mode={mode}
          onModeChange={(nextMode) => {
            setMode(nextMode);
            if (nextMode === 'transition') {
              setCameraMotion('transition');
            } else if (cameraMotion === 'transition') {
              setCameraMotion('dolly-in');
            }
            setVideoError(null);
            setPromptErrorMessage(null);
          }}
          frame1={frame1}
          frame2={frame2}
          onUploadFrame1={(file) => void handleUploadFrame(1, file)}
          onUploadFrame2={(file) => void handleUploadFrame(2, file)}
          onClearFrame1={() => setFrame1(null)}
          onClearFrame2={() => setFrame2(null)}
          onLoadSample={handleLoadSample}
          aspectRatio={aspectRatio}
          onAspectRatioChange={setAspectRatio}
          durationSeconds={durationSeconds}
          onDurationChange={setDurationSeconds}
          visualStyle={visualStyle}
          onVisualStyleChange={setVisualStyle}
          targetEngine={targetEngine}
          onTargetEngineChange={setTargetEngine}
          reviewerOption={reviewerOption}
          onReviewerOptionChange={(nextOption) => {
            setReviewerOption(nextOption);
            setCustomReviewerImage(null);
          }}
          customReviewerImage={customReviewerImage}
          onUploadCustomReviewer={(file) => void handleUploadCustomReviewer(file)}
          onResetCustomReviewer={() => setCustomReviewerImage(null)}
          reviewerSpeechScript={reviewerSpeechScript}
          onReviewerSpeechScriptChange={setReviewerSpeechScript}
          showSubtitles={showSubtitles}
          onShowSubtitlesChange={setShowSubtitles}
          cameraMotion={cameraMotion}
          onCameraMotionChange={setCameraMotion}
          atmosphere={atmosphere}
          onAtmosphereChange={setAtmosphere}
          thaiInstruction={thaiInstruction}
          onThaiInstructionChange={setThaiInstruction}
          isRenderingVideo={isRenderingVideo}
          videoProgress={videoProgress}
          videoRenderStage={videoRenderStage}
          videoOutput={videoOutput}
          videoError={videoError}
          previewCanvasRef={previewCanvasRef}
          onCreateVideo={() => void handleCreateVideo()}
          onCancelVideo={handleCancelVideo}
          isGeneratingPrompt={isGeneratingPrompt}
          promptErrorMessage={promptErrorMessage}
          result={result}
          isSavedCurrent={isSavedCurrent}
          onGeneratePrompt={() => void handleGeneratePrompt()}
          onSaveResult={handleSaveResult}
          needsWorkspaceAuth={needsWorkspaceAuth || !workspaceToken}
          isSigningInWorkspace={isSigningInWorkspace}
          workspaceUserEmail={workspaceUser?.email}
          onSignInWorkspace={() => void handleWorkspaceSignIn()}
          onPickFromDrive={(target) => void handlePickFromDrive(target)}
          onOpenWorkspaceTab={(tab) => {
            setWorkspaceModalTab(tab);
            setWorkspaceModalOpen(true);
          }}
          onQuickUploadVideoToDrive={() => void handleQuickUploadVideoToDrive()}
          isUploadingVideoToDrive={isQuickUploadingToDrive}
        />
      )}

      {activeView === 'library' && (
        <PromptLibraryView
          items={savedLibrary}
          onLoadPrompt={handleLoadFromLibrary}
          onDeletePrompt={handleDeleteFromLibrary}
          onGoToStudio={() => setActiveView('studio')}
        />
      )}

      {activeView === 'system' && (
        <SystemPromptView
          systemInstruction={systemInstruction}
          onChangeSystemInstruction={setSystemInstruction}
        />
      )}

      {activeView === 'guide' && (
        <WorkspaceGuideView
          completedSteps={completedGuideSteps}
          onToggleStep={handleToggleGuideStep}
          onGoToStudio={() => setActiveView('studio')}
        />
      )}

      <WorkspaceModal
        isOpen={workspaceModalOpen}
        initialTab={workspaceModalTab}
        onClose={() => setWorkspaceModalOpen(false)}
        user={workspaceUser}
        accessToken={workspaceToken}
        needsAuth={needsWorkspaceAuth || !workspaceToken}
        isSigningIn={isSigningInWorkspace}
        authError={workspaceAuthError}
        onSignIn={handleWorkspaceSignIn}
        onSignOut={handleWorkspaceSignOut}
        mode={mode}
        aspectRatio={aspectRatio}
        reviewerOption={reviewerOption}
        videoOutput={videoOutput}
        directorResult={result}
        uploadedDriveVideo={uploadedDriveVideo}
        onUploadedDriveVideo={setUploadedDriveVideo}
        onImportDriveImage={handleImportDriveImage}
      />
    </div>
  );
}
