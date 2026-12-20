import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  HardDriveUpload,
  Loader2,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { DirectorResult, FrameMode, ReviewerOption } from '../director/types';
import { buildMp4DownloadFilename, type RenderedVideoOutput } from '../director/videoEngine';
import type { AspectRatio } from '../director/types';
import { WORKSPACE_PROJECT_ID } from '../services/googleAuth';
import {
  deleteDriveFile,
  downloadDriveFileAsFile,
  listDriveImages,
  listGoogleChatMessages,
  listGoogleChatSpaces,
  openGoogleImagePicker,
  sendGoogleChatMessage,
  uploadMp4ToGoogleDrive,
} from '../services/googleWorkspace';
import {
  buildChatShareMessage,
  type ChatErrorAnalysis,
  type ChatMessageSummary,
  type ChatSpaceSummary,
  type DriveFileSummary,
} from '../services/workspaceUtils';
import { ConfirmActionModal } from './ConfirmActionModal';
import { GoogleSignInButton } from './GoogleSignInButton';

export type WorkspaceTab = 'drive' | 'chat';

interface WorkspaceModalProps {
  isOpen: boolean;
  initialTab: WorkspaceTab;
  onClose: () => void;
  user: User | null;
  accessToken: string | null;
  needsAuth: boolean;
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<string | null>;
  onSignOut: () => Promise<void>;
  mode: FrameMode;
  aspectRatio: AspectRatio;
  reviewerOption: ReviewerOption;
  videoOutput: RenderedVideoOutput | null;
  directorResult: DirectorResult | null;
  uploadedDriveVideo: DriveFileSummary | null;
  onUploadedDriveVideo: (file: DriveFileSummary | null) => void;
  onImportDriveImage: (target: 'frame1' | 'frame2' | 'reviewer', file: File) => void;
}

export function WorkspaceModal({
  isOpen,
  initialTab,
  onClose,
  user,
  accessToken,
  needsAuth,
  isSigningIn,
  authError,
  onSignIn,
  onSignOut,
  mode,
  aspectRatio,
  reviewerOption,
  videoOutput,
  directorResult,
  uploadedDriveVideo,
  onUploadedDriveVideo,
  onImportDriveImage,
}: WorkspaceModalProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [importTarget, setImportTarget] = useState<'frame1' | 'frame2' | 'reviewer'>('frame1');

  // Google Drive state
  const [driveSearch, setDriveSearch] = useState('');
  const [driveFiles, setDriveFiles] = useState<DriveFileSummary[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [isPickingFile, setIsPickingFile] = useState(false);
  const [isImportingFileId, setIsImportingFileId] = useState<string | null>(null);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [driveStatusMsg, setDriveStatusMsg] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [pendingDeleteFile, setPendingDeleteFile] = useState<DriveFileSummary | null>(null);
  const [isDeletingFile, setIsDeletingFile] = useState(false);

  // Google Chat state
  const [chatSpaces, setChatSpaces] = useState<ChatSpaceSummary[]>([]);
  const [selectedSpaceName, setSelectedSpaceName] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessageSummary[]>([]);
  const [isLoadingChatSpaces, setIsLoadingChatSpaces] = useState(false);
  const [isLoadingChatMessages, setIsLoadingChatMessages] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatErrorAnalysis, setChatErrorAnalysis] = useState<ChatErrorAnalysis | null>(null);
  const [chatCustomNote, setChatCustomNote] = useState('');
  const [includeDriveLink, setIncludeDriveLink] = useState(true);
  const [includePrompt, setIncludePrompt] = useState(true);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatSentSuccess, setChatSentSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const loadDriveFiles = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride ?? accessToken;
      if (!token) return;
      setIsLoadingDrive(true);
      setDriveError(null);
      try {
        const files = await listDriveImages(token, driveSearch);
        setDriveFiles(files);
      } catch (err) {
        setDriveError(
          err instanceof Error ? err.message : 'ไม่สามารถโหลดรายการไฟล์จาก Google Drive ได้'
        );
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [accessToken, driveSearch]
  );

  const loadChatSpaces = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride ?? accessToken;
      if (!token) return;
      setIsLoadingChatSpaces(true);
      setChatError(null);
      setChatErrorAnalysis(null);
      try {
        const spaces = await listGoogleChatSpaces(token);
        setChatSpaces(spaces);
        if (spaces.length > 0) {
          setSelectedSpaceName((prev) =>
            prev && spaces.some((s) => s.name === prev) ? prev : spaces[0].name
          );
        }
      } catch (err) {
        const typedErr = err as Error & { chatAnalysis?: ChatErrorAnalysis };
        setChatError(typedErr.message || 'ไม่สามารถโหลด Google Chat Spaces ได้');
        setChatErrorAnalysis(typedErr.chatAnalysis ?? null);
      } finally {
        setIsLoadingChatSpaces(false);
      }
    },
    [accessToken]
  );

  const loadChatMessagesForSpace = useCallback(
    async (spaceName: string, tokenOverride?: string) => {
      const token = tokenOverride ?? accessToken;
      if (!token || !spaceName) return;
      setIsLoadingChatMessages(true);
      setChatError(null);
      setChatErrorAnalysis(null);
      try {
        const messages = await listGoogleChatMessages(token, spaceName);
        setChatMessages(messages);
      } catch (err) {
        const typedErr = err as Error & { chatAnalysis?: ChatErrorAnalysis };
        setChatError(typedErr.message || 'ไม่สามารถโหลดข้อความใน Google Chat ได้');
        setChatErrorAnalysis(typedErr.chatAnalysis ?? null);
      } finally {
        setIsLoadingChatMessages(false);
      }
    },
    [accessToken]
  );

  useEffect(() => {
    if (!isOpen || !accessToken) return;
    if (activeTab === 'drive' && driveFiles.length === 0 && !isLoadingDrive) {
      void loadDriveFiles(accessToken);
    }
    if (activeTab === 'chat' && chatSpaces.length === 0 && !isLoadingChatSpaces && !chatError) {
      void loadChatSpaces(accessToken);
    }
  }, [
    isOpen,
    accessToken,
    activeTab,
    driveFiles.length,
    isLoadingDrive,
    chatSpaces.length,
    isLoadingChatSpaces,
    chatError,
    loadDriveFiles,
    loadChatSpaces,
  ]);

  useEffect(() => {
    if (isOpen && activeTab === 'chat' && accessToken && selectedSpaceName) {
      void loadChatMessagesForSpace(selectedSpaceName, accessToken);
    }
  }, [isOpen, activeTab, accessToken, selectedSpaceName, loadChatMessagesForSpace]);

  if (!isOpen) return null;

  const ensureAuthenticatedToken = async (): Promise<string | null> => {
    if (accessToken) return accessToken;
    return await onSignIn();
  };

  const handleOpenPicker = async () => {
    setDriveError(null);
    setDriveStatusMsg(null);
    const token = await ensureAuthenticatedToken();
    if (!token) return;

    setIsPickingFile(true);
    try {
      const picked = await openGoogleImagePicker(token);
      if (!picked) return;
      setIsImportingFileId(picked.id);
      const file = await downloadDriveFileAsFile(token, picked.id, picked.name, picked.mimeType);
      onImportDriveImage(importTarget, file);
      setDriveStatusMsg(`นำเข้าภาพ "${picked.name}" จาก Google Picker สำเร็จ`);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'ไม่สามารถเปิด Google Picker หรือโหลดภาพได้'
      );
    } finally {
      setIsPickingFile(false);
      setIsImportingFileId(null);
    }
  };

  const handleImportDriveListFile = async (item: DriveFileSummary) => {
    if (!accessToken) return;
    setDriveError(null);
    setDriveStatusMsg(null);
    setIsImportingFileId(item.id);
    try {
      const file = await downloadDriveFileAsFile(accessToken, item.id, item.name, item.mimeType);
      onImportDriveImage(importTarget, file);
      setDriveStatusMsg(`นำเข้าภาพ "${item.name}" จาก Google Drive สำเร็จ`);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'ไม่สามารถดาวน์โหลดภาพจาก Google Drive ได้'
      );
    } finally {
      setIsImportingFileId(null);
    }
  };

  const handleUploadVideoToDrive = async () => {
    if (!videoOutput) return;
    setDriveError(null);
    setDriveStatusMsg(null);
    const token = await ensureAuthenticatedToken();
    if (!token) return;

    setIsUploadingVideo(true);
    try {
      const filename = buildMp4DownloadFilename(aspectRatio, videoOutput.durationSeconds);
      const videoBlob = await fetch(videoOutput.videoUrl).then((r) => r.blob());
      const uploaded = await uploadMp4ToGoogleDrive(token, videoBlob, filename);
      onUploadedDriveVideo(uploaded);
      setDriveStatusMsg(`บันทึก "${uploaded.name}" ลง Google Drive เรียบร้อยแล้ว`);
      await loadDriveFiles(token);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกไฟล์ .mp4 ลง Google Drive ได้'
      );
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleConfirmDeleteDriveFile = async () => {
    if (!pendingDeleteFile || !accessToken) return;
    setIsDeletingFile(true);
    setDriveError(null);
    try {
      await deleteDriveFile(accessToken, pendingDeleteFile.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== pendingDeleteFile.id));
      if (uploadedDriveVideo?.id === pendingDeleteFile.id) {
        onUploadedDriveVideo(null);
      }
      setDriveStatusMsg(`ลบไฟล์ "${pendingDeleteFile.name}" จาก Google Drive แล้ว`);
      setPendingDeleteFile(null);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'ไม่สามารถลบไฟล์จาก Google Drive ได้'
      );
      setPendingDeleteFile(null);
    } finally {
      setIsDeletingFile(false);
    }
  };

  const selectedSpaceObj = chatSpaces.find((s) => s.name === selectedSpaceName);
  const composedChatText = buildChatShareMessage({
    title: 'Gentermann Studio Video',
    driveWebViewLink: includeDriveLink ? uploadedDriveVideo?.webViewLink : undefined,
    spokenScriptTh: videoOutput?.spokenScriptTh,
    masterPrompt: includePrompt ? directorResult?.masterPrompt : undefined,
    customNote: chatCustomNote,
  });

  const handleConfirmSendChat = async () => {
    if (!accessToken || !selectedSpaceName || !composedChatText) return;
    setIsSendingChat(true);
    setChatError(null);
    setChatErrorAnalysis(null);
    setChatSentSuccess(null);
    try {
      const sent = await sendGoogleChatMessage(accessToken, selectedSpaceName, composedChatText);
      setChatMessages((prev) => [sent, ...prev]);
      setChatSentSuccess(
        `ส่งข้อความไปยัง "${selectedSpaceObj?.displayName || selectedSpaceName}" สำเร็จ`
      );
      setChatCustomNote('');
      setConfirmSendOpen(false);
    } catch (err) {
      const typedErr = err as Error & { chatAnalysis?: ChatErrorAnalysis };
      setChatError(typedErr.message || 'ไม่สามารถส่งข้อความเข้า Google Chat ได้');
      setChatErrorAnalysis(typedErr.chatAnalysis ?? null);
      setConfirmSendOpen(false);
    } finally {
      setIsSendingChat(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-modal-title"
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm"
      >
        <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/[0.12] bg-[#13161C] shadow-2xl">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#101319] px-4 py-3.5 sm:px-6">
            <div>
              <h2
                id="workspace-modal-title"
                className="font-display text-base font-semibold text-[#F3F5F8]"
              >
                Google Workspace · Picker, Drive &amp; Chat
              </h2>
              <p className="mt-0.5 text-xs text-[#8A93A2]">
                เลือกรูปจาก Google Drive, บันทึกวิดีโอ .mp4 ขึ้น Drive และแชร์เข้า Google Chat
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง Google Workspace"
              className="rounded-lg p-1.5 text-[#8A93A2] hover:bg-white/[0.08] hover:text-[#F3F5F8]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Auth Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0D11] px-4 py-3 sm:px-6">
            {needsAuth || !accessToken ? (
              <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-[#C4CBD6]">
                  <span className="font-medium text-[#F3F5F8]">
                    เชื่อมต่อบัญชี Google ของคุณ
                  </span>
                  <span className="block text-[#8A93A2]">
                    เพื่อใช้งาน Google Picker, Google Drive และ Google Chat
                  </span>
                </div>
                <GoogleSignInButton
                  onClick={() => void onSignIn()}
                  loading={isSigningIn}
                />
              </div>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {user?.photoURL && (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Google user'}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded-full border border-white/15"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#F3F5F8]">
                      {user?.displayName || 'บัญชี Google Workspace'}
                    </p>
                    <p className="truncate text-[11px] text-emerald-400">
                      เชื่อมต่อแล้ว · {user?.email || 'Access Token พร้อมใช้งาน'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#151922] px-3 py-1.5 text-xs font-medium text-[#D5DAE2] hover:bg-[#1E2430]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            )}

            {authError && (
              <p role="alert" className="w-full text-xs text-rose-300">
                {authError}
              </p>
            )}
          </div>

          {/* Service Tabs */}
          <div
            role="tablist"
            aria-label="Google Workspace Services"
            className="grid grid-cols-2 border-b border-white/[0.08] bg-[#101319]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'drive'}
              onClick={() => setActiveTab('drive')}
              className={`flex min-h-[44px] items-center justify-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
                activeTab === 'drive'
                  ? 'border-amber-400 text-amber-300 bg-[#13161C]'
                  : 'border-transparent text-[#8A93A2] hover:text-[#E6E9EF]'
              }`}
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              <span>Google Picker &amp; Drive</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              className={`flex min-h-[44px] items-center justify-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
                activeTab === 'chat'
                  ? 'border-amber-400 text-amber-300 bg-[#13161C]'
                  : 'border-transparent text-[#8A93A2] hover:text-[#E6E9EF]'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Google Chat</span>
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {activeTab === 'drive' && (
              <div className="space-y-5">
                {/* Import Target Selector + Picker Trigger */}
                <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-4 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#F3F5F8]">
                        1. นำเข้ารูปภาพจาก Google Picker / Google Drive
                      </h3>
                      <p className="text-xs text-[#8A93A2]">
                        เลือกช่องปลายทางในสตูดิโอแล้วเปิด Google Picker เพื่อเลือกไฟล์ภาพ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleOpenPicker()}
                      disabled={isPickingFile}
                      className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {isPickingFile ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>เปิด Google Picker</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-[#8A93A2]">นำเข้าใส่ช่อง:</span>
                    <button
                      type="button"
                      onClick={() => setImportTarget('frame1')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                        importTarget === 'frame1'
                          ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                          : 'border-white/[0.08] bg-[#13161C] text-[#949CA8]'
                      }`}
                    >
                      ภาพอ้างอิงหลัก (Frame 1)
                    </button>
                    {mode === 'transition' && (
                      <button
                        type="button"
                        onClick={() => setImportTarget('frame2')}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                          importTarget === 'frame2'
                            ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                            : 'border-white/[0.08] bg-[#13161C] text-[#949CA8]'
                        }`}
                      >
                        เฟรมที่ 2 (Transition)
                      </button>
                    )}
                    {reviewerOption !== 'none' && (
                      <button
                        type="button"
                        onClick={() => setImportTarget('reviewer')}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                          importTarget === 'reviewer'
                            ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                            : 'border-white/[0.08] bg-[#13161C] text-[#949CA8]'
                        }`}
                      >
                        ภาพผู้รีวิว
                      </button>
                    )}
                  </div>
                </div>

                {/* Upload rendered MP4 to Google Drive */}
                <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#F3F5F8]">
                        2. บันทึกวิดีโอ .mp4 ลง Google Drive
                      </h3>
                      <p className="text-xs text-[#8A93A2]">
                        {videoOutput
                          ? `พร้อมอัปโหลดไฟล์ ${buildMp4DownloadFilename(aspectRatio, videoOutput.durationSeconds)}`
                          : 'สร้างวิดีโอในหน้าแรกก่อน เพื่อบันทึกไฟล์ .mp4 ขึ้น Google Drive'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUploadVideoToDrive()}
                      disabled={!videoOutput || isUploadingVideo}
                      className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-white/[0.15] bg-[#191E28] px-4 py-2 text-xs font-semibold text-[#E6E9EF] transition-colors hover:border-amber-400/50 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {isUploadingVideo ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <HardDriveUpload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>บันทึกลง Google Drive</span>
                    </button>
                  </div>

                  {uploadedDriveVideo?.webViewLink && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{uploadedDriveVideo.name}</span>
                      </span>
                      <a
                        href={uploadedDriveVideo.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:underline shrink-0"
                      >
                        <span>เปิดใน Drive</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Status / Error */}
                {driveStatusMsg && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    {driveStatusMsg}
                  </div>
                )}
                {driveError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                  >
                    {driveError}
                  </div>
                )}

                {/* Drive Image Browser */}
                {accessToken && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#949CA8]">
                        รูปภาพล่าสุดใน Google Drive ของคุณ
                      </h3>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void loadDriveFiles();
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={driveSearch}
                          onChange={(e) => setDriveSearch(e.target.value)}
                          placeholder="ค้นหาชื่อไฟล์..."
                          className="w-40 sm:w-48 rounded-md border border-white/[0.1] bg-[#0B0D11] px-2.5 py-1.5 text-xs text-[#E6E9EF] placeholder:text-[#666F7D] focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={isLoadingDrive}
                          aria-label="รีเฟรชรายการไฟล์ Drive"
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-white/[0.1] bg-[#191E28] px-2.5 py-1.5 text-xs text-[#E6E9EF] hover:bg-[#222836]"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>โหลด</span>
                        </button>
                      </form>
                    </div>

                    {isLoadingDrive && driveFiles.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#8A93A2]">
                        กำลังโหลดรายการรูปภาพจาก Google Drive...
                      </div>
                    ) : driveFiles.length === 0 ? (
                      <div className="rounded-lg border border-white/[0.07] bg-[#0B0D11] py-6 text-center text-xs text-[#8A93A2]">
                        ไม่พบรูปภาพที่ตรงกับคำค้นใน Google Drive
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {driveFiles.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#0B0D11] p-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              {file.thumbnailLink ? (
                                <img
                                  src={file.thumbnailLink}
                                  alt={file.name}
                                  referrerPolicy="no-referrer"
                                  className="h-11 w-11 shrink-0 rounded border border-white/10 object-cover bg-[#13161C]"
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-white/10 bg-[#13161C] text-[10px] text-[#8A93A2]">
                                  IMG
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-[#E6E9EF]">
                                  {file.name}
                                </p>
                                <p className="truncate text-[10px] text-[#8A93A2]">
                                  {file.mimeType}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleImportDriveListFile(file)}
                                disabled={isImportingFileId === file.id}
                                className="rounded-md bg-amber-400/15 border border-amber-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-400/25 disabled:opacity-50"
                              >
                                {isImportingFileId === file.id ? 'กำลังโหลด...' : 'ใช้ภาพนี้'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteFile(file)}
                                aria-label={`ลบไฟล์ ${file.name} จาก Drive`}
                                className="rounded-md border border-white/[0.08] p-1.5 text-[#8A93A2] hover:border-rose-400/40 hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'chat' && (
              <div className="space-y-4">
                {!accessToken ? (
                  <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-6 text-center space-y-3">
                    <MessageSquare className="mx-auto h-8 w-8 text-[#8A93A2]" aria-hidden="true" />
                    <p className="text-sm font-medium text-[#F3F5F8]">
                      กรุณาเข้าสู่ระบบ Google เพื่อใช้งาน Google Chat
                    </p>
                    <p className="text-xs text-[#8A93A2]">
                      ใช้บัญชี Google Workspace (Business / Enterprise) เพื่อดู Spaces และส่งลิงก์วิดีโอ/Prompt
                    </p>
                    <div className="pt-1 flex justify-center">
                      <GoogleSignInButton
                        onClick={() => void onSignIn()}
                        loading={isSigningIn}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Chat Space Selector */}
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="chat-space-select"
                          className="text-xs font-semibold text-[#F3F5F8]"
                        >
                          เลือกห้องสนทนา (Google Chat Space)
                        </label>
                        <button
                          type="button"
                          onClick={() => void loadChatSpaces()}
                          disabled={isLoadingChatSpaces}
                          className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#191E28] px-2.5 py-1 text-[11px] text-[#E6E9EF] hover:bg-[#222836]"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${isLoadingChatSpaces ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>รีเฟรช Spaces</span>
                        </button>
                      </div>

                      <select
                        id="chat-space-select"
                        value={selectedSpaceName}
                        onChange={(e) => setSelectedSpaceName(e.target.value)}
                        disabled={chatSpaces.length === 0 || isLoadingChatSpaces}
                        className="w-full rounded-lg border border-white/[0.1] bg-[#13161C] px-3 py-2 text-xs text-[#E6E9EF] focus:border-amber-400 focus:outline-none"
                      >
                        {chatSpaces.length === 0 ? (
                          <option value="">
                            {isLoadingChatSpaces
                              ? 'กำลังโหลดรายชื่อ Google Chat Spaces...'
                              : 'ไม่พบ Google Chat Space'}
                          </option>
                        ) : (
                          chatSpaces.map((sp) => (
                            <option key={sp.name} value={sp.name}>
                              {sp.displayName} ({sp.spaceType})
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    {/* Chat API Prerequisite / Error Diagnostics */}
                    {chatError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100 space-y-2"
                      >
                        <p className="font-semibold text-amber-300">
                          {chatErrorAnalysis?.titleTh || chatError}
                        </p>
                        {chatErrorAnalysis?.detailTh && (
                          <p className="text-amber-100/90">{chatErrorAnalysis.detailTh}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <a
                            href={
                              chatErrorAnalysis?.consoleUrl ||
                              `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${WORKSPACE_PROJECT_ID}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-amber-300 underline"
                          >
                            <span>เปิดตั้งค่า Google Chat App ใน Cloud Console</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    )}

                    {chatSentSuccess && (
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                        {chatSentSuccess}
                      </div>
                    )}

                    {/* Compose Message to Chat */}
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-4 space-y-3">
                      <h3 className="text-xs font-semibold text-[#F3F5F8]">
                        ส่งวิดีโอ / Master Prompt เข้า Google Chat
                      </h3>

                      <div className="flex flex-wrap gap-4 text-xs text-[#C4CBD6]">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={includeDriveLink}
                            onChange={(e) => setIncludeDriveLink(e.target.checked)}
                            disabled={!uploadedDriveVideo?.webViewLink}
                            className="h-3.5 w-3.5 accent-amber-400"
                          />
                          <span>
                            แนบลิงก์ Google Drive (.mp4)
                            {!uploadedDriveVideo?.webViewLink && ' (อัปโหลดในแท็บ Drive ก่อน)'}
                          </span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={includePrompt}
                            onChange={(e) => setIncludePrompt(e.target.checked)}
                            disabled={!directorResult?.masterPrompt}
                            className="h-3.5 w-3.5 accent-amber-400"
                          />
                          <span>แนบ Master English Prompt</span>
                        </label>
                      </div>

                      <textarea
                        rows={3}
                        value={chatCustomNote}
                        onChange={(e) => setChatCustomNote(e.target.value)}
                        placeholder="พิมพ์ข้อความเพิ่มเติมถึงทีม เช่น ฝากตรวจคลิปสินค้าตัวใหม่ครับ..."
                        className="w-full rounded-lg border border-white/[0.1] bg-[#13161C] p-3 text-xs text-[#E6E9EF] placeholder:text-[#666F7D] focus:border-amber-400 focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] text-[#8A93A2]">
                          จะแสดงหน้าต่างยืนยันข้อความก่อนส่งจริงทุกครั้ง
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmSendOpen(true)}
                          disabled={!selectedSpaceName || !composedChatText}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>ส่งเข้า Google Chat</span>
                        </button>
                      </div>
                    </div>

                    {/* Recent Messages in Space */}
                    {selectedSpaceName && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-semibold text-[#949CA8]">
                            ข้อความล่าสุดในห้องนี้
                          </h4>
                          {isLoadingChatMessages && (
                            <span className="text-[11px] text-[#8A93A2]">กำลังโหลด...</span>
                          )}
                        </div>
                        {chatMessages.length === 0 ? (
                          <div className="rounded-lg border border-white/[0.06] bg-[#0B0D11] px-3 py-4 text-center text-xs text-[#8A93A2]">
                            ยังไม่มีข้อความล่าสุดในห้องนี้
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {chatMessages.map((msg) => (
                              <div
                                key={msg.name}
                                className="rounded-lg border border-white/[0.06] bg-[#0B0D11] px-3 py-2 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8A93A2]">
                                  <span className="font-semibold text-[#C4CBD6]">
                                    {msg.senderName}
                                  </span>
                                  {msg.createTime && (
                                    <span>
                                      {new Date(msg.createTime).toLocaleString('th-TH', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        day: 'numeric',
                                        month: 'short',
                                      })}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 whitespace-pre-wrap text-[#E6E9EF]">
                                  {msg.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Explicit Confirmation Modal for Deleting a Drive File */}
      <ConfirmActionModal
        isOpen={Boolean(pendingDeleteFile)}
        title="ยืนยันการลบไฟล์ใน Google Drive"
        description={`คุณต้องการลบไฟล์ "${pendingDeleteFile?.name || ''}" ออกจาก Google Drive ใช่หรือไม่?`}
        variant="danger"
        confirmLabel="ยืนยันลบไฟล์"
        isProcessing={isDeletingFile}
        onConfirm={() => void handleConfirmDeleteDriveFile()}
        onCancel={() => setPendingDeleteFile(null)}
      />

      {/* Explicit Confirmation Modal for Sending a Google Chat Message */}
      <ConfirmActionModal
        isOpen={confirmSendOpen}
        title="ยืนยันการส่งข้อความเข้า Google Chat"
        description={`ระบบจะส่งข้อความด้านล่างไปยังห้อง "${
          selectedSpaceObj?.displayName || selectedSpaceName
        }" ในนามบัญชี Google ของคุณ`}
        previewText={composedChatText}
        variant="primary"
        confirmLabel="ยืนยันส่งข้อความ"
        isProcessing={isSendingChat}
        onConfirm={() => void handleConfirmSendChat()}
        onCancel={() => setConfirmSendOpen(false)}
      />
    </>
  );
}
