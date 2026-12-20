import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeChatApiError,
  buildChatShareMessage,
  buildDriveImageListQuery,
  formatDriveSpaceLabel,
  resolvePickerOrigin,
} from './workspaceUtils';

test('resolvePickerOrigin prefers top-level ancestorOrigin when embedded in iframe', () => {
  const origin = resolvePickerOrigin(
    ['https://inner.example.com', 'https://aistudio.google.com'],
    'https://inner.example.com'
  );
  assert.equal(origin, 'https://aistudio.google.com');
  assert.equal(resolvePickerOrigin([], 'https://localhost:3000'), 'https://localhost:3000');
});

test('buildDriveImageListQuery escapes quotes and appends search condition', () => {
  assert.equal(
    buildDriveImageListQuery(),
    "trashed = false and mimeType contains 'image/'"
  );
  assert.equal(
    buildDriveImageListQuery("serum's bottle"),
    "trashed = false and mimeType contains 'image/' and name contains 'serums bottle'"
  );
});

test('buildChatShareMessage formats Drive video link, speech script, and prompt cleanly', () => {
  const msg = buildChatShareMessage({
    title: 'Gentermann Clip',
    driveWebViewLink: 'https://drive.google.com/file/d/abc/view',
    spokenScriptTh: 'เซรั่มขวดนี้ช่วยให้ผิวชุ่มชื้น',
    masterPrompt: 'Slow dolly in on serum bottle.',
    customNote: 'ฝากตรวจสอบคลิปใหม่ครับ',
  });
  assert.ok(msg.includes('🎬 *Gentermann Clip*'));
  assert.ok(msg.includes('ฝากตรวจสอบคลิปใหม่ครับ'));
  assert.ok(msg.includes('https://drive.google.com/file/d/abc/view'));
  assert.ok(msg.includes('Slow dolly in on serum bottle.'));
});

test('analyzeChatApiError highlights 404 unconfigured Chat app with console link', () => {
  const info = analyzeChatApiError(
    404,
    'Google Chat app not found. To create a Chat app, you must turn on the Chat API.',
    'gen-lang-client-0570481482'
  );
  assert.equal(info.kind, 'app_not_configured');
  assert.ok(info.consoleUrl?.includes('gen-lang-client-0570481482'));
});

test('formatDriveSpaceLabel handles direct messages and named spaces', () => {
  assert.equal(formatDriveSpaceLabel({ displayName: 'Marketing Team', spaceType: 'SPACE' }), 'Marketing Team');
  assert.equal(formatDriveSpaceLabel({ spaceType: 'DIRECT_MESSAGE', name: 'spaces/dm1' }), 'Direct Message');
});
