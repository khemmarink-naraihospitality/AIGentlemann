export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  iconLink?: string;
}

export interface ChatSpaceSummary {
  name: string;
  displayName: string;
  spaceType: string;
}

export interface ChatMessageSummary {
  name: string;
  text: string;
  createTime?: string;
  senderName?: string;
}

export interface ChatErrorAnalysis {
  kind: 'app_not_configured' | 'workspace_account_required' | 'permission_denied' | 'generic';
  titleTh: string;
  detailTh: string;
  consoleUrl?: string;
}

export function resolvePickerOrigin(
  ancestorOrigins: ArrayLike<string> | undefined,
  windowOrigin: string
): string {
  if (ancestorOrigins && ancestorOrigins.length > 0) {
    const topOrigin = ancestorOrigins[ancestorOrigins.length - 1];
    if (topOrigin) {
      return topOrigin;
    }
  }
  return windowOrigin;
}

export function buildDriveImageListQuery(searchTerm?: string): string {
  const base = "trashed = false and mimeType contains 'image/'";
  const cleaned = (searchTerm ?? '').trim().replace(/['\\]/g, '');
  if (!cleaned) {
    return base;
  }
  return `${base} and name contains '${cleaned}'`;
}

export function buildDriveMultipartBoundary(seed: string): string {
  const safe = seed.replace(/[^a-zA-Z0-9_-]/g, '');
  return `genterman_drive_boundary_${safe || 'upload'}`;
}

export function buildChatShareMessage(input: {
  title?: string;
  driveWebViewLink?: string;
  masterPrompt?: string;
  spokenScriptTh?: string;
  customNote?: string;
}): string {
  const lines: string[] = [];
  const customNote = input.customNote?.trim();
  const title = input.title?.trim() || 'Gentermann Video Studio';

  lines.push(`🎬 *${title}*`);

  if (customNote) {
    lines.push(customNote);
  }
  if (input.driveWebViewLink?.trim()) {
    lines.push(`📁 Google Drive (.mp4): ${input.driveWebViewLink.trim()}`);
  }
  if (input.spokenScriptTh?.trim()) {
    lines.push(`🗣️ บทพูดรีวิว: "${input.spokenScriptTh.trim()}"`);
  }
  if (input.masterPrompt?.trim()) {
    lines.push(`✨ Master Prompt:\n${input.masterPrompt.trim()}`);
  }

  return lines.join('\n\n').trim();
}

export function analyzeChatApiError(
  status: number,
  rawMessage: string,
  projectId: string
): ChatErrorAnalysis {
  const lower = rawMessage.toLowerCase();
  const consoleUrl = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${encodeURIComponent(
    projectId
  )}`;

  if (status === 404 || lower.includes('chat app not found')) {
    return {
      kind: 'app_not_configured',
      titleTh: 'ยังไม่ได้ตั้งค่า Google Chat App ใน Google Cloud Console',
      detailTh:
        'ระบบเปิดใช้งาน Chat API แล้ว แต่ยังต้องกรอกข้อมูล App (ชื่อ, รูปไอคอน, คำอธิบาย) ในหน้า Google Chat API > Configuration ของโปรเจกต์ก่อน จึงจะส่ง/อ่านข้อความได้',
      consoleUrl,
    };
  }

  if (
    status === 403 &&
    (lower.includes('google workspace') ||
      lower.includes('consumer') ||
      lower.includes('not supported') ||
      lower.includes('chat_service_disabled') ||
      lower.includes('insufficient'))
  ) {
    return {
      kind: 'workspace_account_required',
      titleTh: 'บัญชีนี้ไม่มีสิทธิ์ใช้งาน Google Chat API',
      detailTh:
        'Google Chat API รองรับเฉพาะบัญชี Google Workspace (Business / Enterprise) ที่เปิดใช้ Google Chat เท่านั้น บัญชี @gmail.com ทั่วไปไม่สามารถเรียก API นี้ได้',
      consoleUrl,
    };
  }

  if (status === 401 || status === 403) {
    return {
      kind: 'permission_denied',
      titleTh: 'สิทธิ์เข้าถึง Google Chat ไม่เพียงพอหรือโทเคนหมดอายุ',
      detailTh: 'กรุณากด Sign in with Google ใหม่อีกครั้งและอนุญาตสิทธิ์ Google Chat',
      consoleUrl,
    };
  }

  return {
    kind: 'generic',
    titleTh: 'ไม่สามารถเชื่อมต่อ Google Chat ได้',
    detailTh: rawMessage || 'เกิดข้อผิดพลาดระหว่างเรียก Google Chat API',
  };
}

export function formatDriveSpaceLabel(space: {
  displayName?: string;
  spaceType?: string;
  name?: string;
}): string {
  const display = space.displayName?.trim();
  if (display) return display;
  if (space.spaceType === 'DIRECT_MESSAGE') return 'Direct Message';
  return space.name || 'Unnamed Space';
}
