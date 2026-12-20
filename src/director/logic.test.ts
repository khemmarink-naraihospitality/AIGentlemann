import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUserPromptPayload,
  filterSavedPrompts,
  formatMasterPromptForClipboard,
  getSpeechWordBudgetForDuration,
  normalizeProductBounds,
  parseDirectorMarkdownOrJson,
  SEEDED_LIBRARY,
  validateDirectorInput,
} from './logic';

test('validateDirectorInput enforces required frames and allows empty Thai instruction', () => {
  const missingFrame1 = validateDirectorInput({
    mode: 'single',
    hasImage1: false,
    hasImage2: false,
    thaiInstruction: 'ซูมเข้าไปช้าๆ',
  });
  assert.equal(missingFrame1.valid, false);

  const missingFrame2InTransition = validateDirectorInput({
    mode: 'transition',
    hasImage1: true,
    hasImage2: false,
    thaiInstruction: 'เชื่อมภาพอย่างนุ่มนวล',
  });
  assert.equal(missingFrame2InTransition.valid, false);

  const emptyInstructionAllowed = validateDirectorInput({
    mode: 'single',
    hasImage1: true,
    hasImage2: false,
    thaiInstruction: '   ',
  });
  assert.equal(emptyInstructionAllowed.valid, true);

  const validTransition = validateDirectorInput({
    mode: 'transition',
    hasImage1: true,
    hasImage2: true,
    thaiInstruction: '',
  });
  assert.equal(validTransition.valid, true);
});

test('buildUserPromptPayload includes technical specs, visual style keywords, and auto-direct fallback', () => {
  const payload = buildUserPromptPayload({
    mode: 'single',
    aspectRatio: '9:16',
    durationSeconds: 8,
    visualStyle: 'commercial',
    targetEngine: 'Veo 3',
    thaiInstruction: 'ซูมเข้าสินค้าช้าๆ',
  });
  assert.match(payload, /Requested Aspect Ratio: 9:16/);
  assert.match(payload, /Requested Duration: 8 seconds/);
  assert.match(payload, /Target Video Model: Veo 3/);
  assert.match(payload, /Luxury Commercial/);
  assert.match(payload, /ซูมเข้าสินค้าช้าๆ/);

  const autoPayload = buildUserPromptPayload({
    mode: 'single',
    aspectRatio: '9:16',
    durationSeconds: 8,
    visualStyle: 'cinematic',
    targetEngine: 'Veo 3',
    thaiInstruction: '',
  });
  assert.match(autoPayload, /ไม่ระบุคำสั่งเพิ่มเติม/);
  assert.match(autoPayload, /No Reviewer/);

  const femalePayload = buildUserPromptPayload({
    mode: 'single',
    aspectRatio: '9:16',
    durationSeconds: 8,
    visualStyle: 'commercial',
    targetEngine: 'Veo 3',
    reviewerOption: 'female',
    thaiInstruction: '',
  });
  assert.match(femalePayload, /Female Reviewer/);
  assert.match(femalePayload, /female presenter\/reviewer/i);

  const malePayload = buildUserPromptPayload({
    mode: 'single',
    aspectRatio: '16:9',
    durationSeconds: 5,
    visualStyle: 'cinematic',
    targetEngine: 'Google Vids',
    reviewerOption: 'male',
    thaiInstruction: '',
  });
  assert.match(malePayload, /Male Reviewer/);
  assert.match(malePayload, /male presenter\/reviewer/i);
});

test('parseDirectorMarkdownOrJson handles both JSON and structured Markdown responses', () => {
  const jsonResult = parseDirectorMarkdownOrJson(
    JSON.stringify({
      masterPrompt: 'Slow dolly push-in on wet slate bottle.',
      directorsNotes: 'ใช้การซูมช้าเพื่อเน้นรายละเอียดหยดน้ำ',
      shotType: 'Macro',
      cameraMovement: 'Dolly In',
      lightingMood: 'Studio Rim',
      pacingSummary: '8s smooth',
    })
  );
  assert.equal(jsonResult.masterPrompt, 'Slow dolly push-in on wet slate bottle.');
  assert.equal(jsonResult.cameraMovement, 'Dolly In');

  const mdResult = parseDirectorMarkdownOrJson(
    `**🎬 Master English Prompt:** Slow pan across sunlit cafe counter.\n\n**📝 คำอธิบายมุมกล้อง (Director's Notes):** แพนกล้องช้าๆ รับแสงเช้า`
  );
  assert.equal(mdResult.masterPrompt, 'Slow pan across sunlit cafe counter.');
  assert.equal(mdResult.directorsNotes, 'แพนกล้องช้าๆ รับแสงเช้า');
});

test('filterSavedPrompts filters by aspectRatio and text query', () => {
  const onlyVertical = filterSavedPrompts(SEEDED_LIBRARY, {
    query: '',
    aspectRatio: '9:16',
  });
  assert.equal(onlyVertical.length, 1);
  assert.equal(onlyVertical[0].id, 'seed-serum-8s');

  const searchCoffee = filterSavedPrompts(SEEDED_LIBRARY, {
    query: 'coffee',
    aspectRatio: 'all',
  });
  assert.equal(searchCoffee.length, 1);
  assert.equal(searchCoffee[0].id, 'seed-cafe-transition');
});

test('formatMasterPromptForClipboard returns clean copyable prompt or annotated version', () => {
  const sample = SEEDED_LIBRARY[0].result;
  assert.equal(formatMasterPromptForClipboard(sample), sample.masterPrompt);
  const withNotes = formatMasterPromptForClipboard(sample, {
    includeNotes: true,
    aspectRatio: '9:16',
    durationSeconds: 8,
  });
  assert.match(withNotes, /\[Specs: 9:16 · 8s\]/);
  assert.match(withNotes, /Director's Notes:/);
});

test('getSpeechWordBudgetForDuration and normalizeProductBounds validate bounds and budgets', () => {
  const shortBudget = getSpeechWordBudgetForDuration(3);
  const mediumBudget = getSpeechWordBudgetForDuration(8);
  assert.ok(shortBudget.maxWords < mediumBudget.maxWords);

  const normalized = normalizeProductBounds({
    xMin: 0.3,
    yMin: 0.14,
    xMax: 0.7,
    yMax: 0.78,
    extractableObject: true,
    tiltDeg: 5,
  });
  assert.equal(normalized.xMin, 0.3);
  assert.equal(normalized.tiltDeg, 5);

  const degenerate = normalizeProductBounds({
    xMin: 0.5,
    xMax: 0.51,
    yMin: -1,
    yMax: 2,
    tiltDeg: 99,
  });
  assert.equal(degenerate.xMin, 0.22);
  assert.equal(degenerate.xMax, 0.78);
  assert.equal(degenerate.tiltDeg, 15);
});

