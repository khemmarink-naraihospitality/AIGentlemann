import {
  analyzeChatApiError,
  buildDriveImageListQuery,
  buildDriveMultipartBoundary,
  formatDriveSpaceLabel,
  resolvePickerOrigin,
  type ChatMessageSummary,
  type ChatSpaceSummary,
  type DriveFileSummary,
} from './workspaceUtils';
import { WORKSPACE_PROJECT_ID } from './googleAuth';

export interface PickedDriveFile {
  id: string;
  name: string;
  mimeType: string;
  url?: string;
}

interface GooglePickerDoc {
  id?: string;
  name?: string;
  mimeType?: string;
  url?: string;
}

interface GooglePickerResponse {
  action?: string;
  docs?: GooglePickerDoc[];
}

interface GoogleNamespace {
  picker: {
    Action: {
      PICKED: string;
      CANCEL: string;
    };
    ViewId: {
      DOCS: string;
      DOCS_IMAGES: string;
      RECENTLY_PICKED: string;
    };
    DocsView: new (viewId?: string) => {
      setIncludeFolders: (include: boolean) => unknown;
      setMimeTypes: (mimeTypes: string) => unknown;
    };
    PickerBuilder: new () => {
      addView: (view: unknown) => GooglePickerBuilder;
      setOAuthToken: (token: string) => GooglePickerBuilder;
      setOrigin: (origin: string) => GooglePickerBuilder;
      setTitle: (title: string) => GooglePickerBuilder;
      setCallback: (cb: (data: GooglePickerResponse) => void) => GooglePickerBuilder;
      build: () => { setVisible: (visible: boolean) => void };
    };
  };
}

type GooglePickerBuilder = ReturnType<GoogleNamespace['picker']['PickerBuilder']['prototype']['addView']>;

interface GapiNamespace {
  load: (api: string, options: { callback: () => void; onerror?: () => void }) => void;
}

declare global {
  interface Window {
    gapi?: GapiNamespace;
    google?: GoogleNamespace;
  }
}

let pickerLoadPromise: Promise<void> | null = null;

export function ensureGooglePickerLoaded(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Picker requires a browser environment.'));
  }

  if (window.google?.picker) {
    return Promise.resolve();
  }

  if (pickerLoadPromise) {
    return pickerLoadPromise;
  }

  pickerLoadPromise = new Promise<void>((resolve, reject) => {
    const loadPickerModule = () => {
      if (!window.gapi) {
        reject(new Error('Google API client (gapi) failed to initialize.'));
        return;
      }
      window.gapi.load('picker', {
        callback: () => {
          if (window.google?.picker) {
            resolve();
          } else {
            reject(new Error('Google Picker module did not expose google.picker.'));
          }
        },
        onerror: () => {
          reject(new Error('ไม่สามารถโหลด Google Picker module ได้'));
        },
      });
    };

    if (window.gapi) {
      loadPickerModule();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-google-apis="true"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', loadPickerModule, { once: true });
      existingScript.addEventListener(
        'error',
        () => reject(new Error('ไม่สามารถโหลดสคริปต์ https://apis.google.com/js/api.js ได้')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.dataset.googleApis = 'true';
    script.onload = loadPickerModule;
    script.onerror = () => {
      pickerLoadPromise = null;
      reject(new Error('ไม่สามารถโหลด Google Picker API ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต'));
    };
    document.head.appendChild(script);
  });

  return pickerLoadPromise;
}

export async function openGoogleImagePicker(
  accessToken: string
): Promise<PickedDriveFile | null> {
  await ensureGooglePickerLoaded();

  const googlePicker = window.google?.picker;
  if (!googlePicker) {
    throw new Error('Google Picker ยังไม่พร้อมใช้งาน');
  }

  const pickerOrigin = resolvePickerOrigin(
    window.location.ancestorOrigins,
    window.location.origin
  );

  return new Promise<PickedDriveFile | null>((resolve) => {
    const imagesView = new googlePicker.DocsView(googlePicker.ViewId.DOCS_IMAGES);
    imagesView.setIncludeFolders(true);
    imagesView.setMimeTypes('image/png,image/jpeg,image/webp');

    const picker = new googlePicker.PickerBuilder()
      .addView(imagesView)
      .addView(googlePicker.ViewId.DOCS)
      .setOAuthToken(accessToken)
      .setOrigin(pickerOrigin)
      .setTitle('เลือกรูปภาพจาก Google Drive')
      .setCallback((data: GooglePickerResponse) => {
        if (data.action === googlePicker.Action.PICKED && data.docs && data.docs.length > 0) {
          const doc = data.docs[0];
          if (doc?.id) {
            resolve({
              id: doc.id,
              name: doc.name || 'drive-image.jpg',
              mimeType: doc.mimeType || 'image/jpeg',
              url: doc.url,
            });
            return;
          }
        }
        if (data.action === googlePicker.Action.CANCEL || data.action === googlePicker.Action.PICKED) {
          resolve(null);
        }
      })
      .build();

    picker.setVisible(true);
  });
}

async function parseGoogleApiError(res: Response): Promise<{ status: number; message: string }> {
  const status = res.status;
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    return {
      status,
      message: body?.error?.message || `HTTP ${status}`,
    };
  } catch {
    return { status, message: `HTTP ${status}` };
  }
}

export async function listDriveImages(
  accessToken: string,
  searchTerm?: string
): Promise<DriveFileSummary[]> {
  const q = buildDriveImageListQuery(searchTerm);
  const params = new URLSearchParams({
    q,
    pageSize: '12',
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,size,thumbnailLink,webViewLink,iconLink)',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    throw new Error(`Google Drive error (${err.status}): ${err.message}`);
  }

  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return Array.isArray(data.files) ? data.files : [];
}

export async function downloadDriveFileAsFile(
  accessToken: string,
  fileId: string,
  fileName: string,
  mimeType: string
): Promise<File> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    throw new Error(`ไม่สามารถดาวน์โหลดไฟล์จาก Google Drive (${err.status}): ${err.message}`);
  }

  const blob = await res.blob();
  const resolvedType =
    blob.type && blob.type.startsWith('image/')
      ? blob.type
      : mimeType.startsWith('image/')
        ? mimeType
        : 'image/jpeg';

  return new File([blob], fileName, { type: resolvedType });
}

export async function uploadMp4ToGoogleDrive(
  accessToken: string,
  videoBlob: Blob,
  fileName: string
): Promise<DriveFileSummary> {
  const boundary = buildDriveMultipartBoundary(`${Date.now()}`);
  const metadata = JSON.stringify({
    name: fileName,
    mimeType: 'video/mp4',
  });

  const headerPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: video/mp4\r\n\r\n`;
  const footerPart = `\r\n--${boundary}--`;

  const multipartBody = new Blob([headerPart, videoBlob, footerPart], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,size,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    throw new Error(`อัปโหลดวิดีโอไป Google Drive ไม่สำเร็จ (${err.status}): ${err.message}`);
  }

  return (await res.json()) as DriveFileSummary;
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    throw new Error(`ลบไฟล์ใน Google Drive ไม่สำเร็จ (${err.status}): ${err.message}`);
  }
}

export async function listGoogleChatSpaces(accessToken: string): Promise<ChatSpaceSummary[]> {
  const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=30', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    const analysis = analyzeChatApiError(err.status, err.message, WORKSPACE_PROJECT_ID);
    const error = new Error(analysis.titleTh) as Error & { chatAnalysis?: typeof analysis };
    error.chatAnalysis = analysis;
    throw error;
  }

  const data = (await res.json()) as {
    spaces?: Array<{ name?: string; displayName?: string; spaceType?: string }>;
  };

  return (data.spaces ?? [])
    .filter((s): s is { name: string; displayName?: string; spaceType?: string } => Boolean(s.name))
    .map((s) => ({
      name: s.name,
      displayName: formatDriveSpaceLabel(s),
      spaceType: s.spaceType || 'SPACE',
    }));
}

export async function listGoogleChatMessages(
  accessToken: string,
  spaceName: string
): Promise<ChatMessageSummary[]> {
  const res = await fetch(
    `https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=8&orderBy=createTime desc`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    const analysis = analyzeChatApiError(err.status, err.message, WORKSPACE_PROJECT_ID);
    const error = new Error(analysis.titleTh) as Error & { chatAnalysis?: typeof analysis };
    error.chatAnalysis = analysis;
    throw error;
  }

  const data = (await res.json()) as {
    messages?: Array<{
      name?: string;
      text?: string;
      createTime?: string;
      sender?: { displayName?: string; name?: string };
    }>;
  };

  return (data.messages ?? [])
    .filter((m): m is NonNullable<typeof m> & { name: string } => Boolean(m.name))
    .map((m) => ({
      name: m.name,
      text: m.text || '(ข้อความไม่มีตัวอักษร / การ์ดแนบ)',
      createTime: m.createTime,
      senderName: m.sender?.displayName || m.sender?.name || 'สมาชิก',
    }));
}

export async function sendGoogleChatMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<ChatMessageSummary> {
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const err = await parseGoogleApiError(res);
    const analysis = analyzeChatApiError(err.status, err.message, WORKSPACE_PROJECT_ID);
    const error = new Error(analysis.titleTh) as Error & { chatAnalysis?: typeof analysis };
    error.chatAnalysis = analysis;
    throw error;
  }

  const data = (await res.json()) as {
    name?: string;
    text?: string;
    createTime?: string;
    sender?: { displayName?: string };
  };

  return {
    name: data.name || `sent-${Date.now()}`,
    text: data.text || text,
    createTime: data.createTime,
    senderName: data.sender?.displayName || 'คุณ',
  };
}
