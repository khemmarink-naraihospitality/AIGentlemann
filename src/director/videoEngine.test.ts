import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMp4DownloadFilename,
  computeCameraTransform,
  computeReviewerFrameRect,
  computeSpeechAnimationState,
  computeSpeechTempoAndEnvelope,
  easeInOutSine,
  generateDeterministicParticles,
  getReviewerRigPreset,
  getVideoDimensions,
  isMp4MimeType,
  REVIEWER_ASSET_PATHS,
  selectPreferredVideoMimeType,
  splitThaiSubtitleChunks,
} from './videoEngine';

test('getVideoDimensions returns accurate 9:16 and 16:9 canvas dimensions', () => {
  assert.deepEqual(getVideoDimensions('9:16'), { width: 540, height: 960 });
  assert.deepEqual(getVideoDimensions('16:9'), { width: 960, height: 540 });
});

test('easeInOutSine clamps inputs and returns smooth boundary values', () => {
  assert.equal(easeInOutSine(-0.5), 0);
  assert.equal(easeInOutSine(0), 0);
  assert.equal(Math.round(easeInOutSine(0.5) * 1000) / 1000, 0.5);
  assert.equal(easeInOutSine(1), 1);
  assert.equal(easeInOutSine(1.5), 1);
});

test('computeCameraTransform computes dolly-in, pull-out, pan-right, and 2-frame transition', () => {
  const dollyStart = computeCameraTransform(0, 'dolly-in', 'single');
  const dollyEnd = computeCameraTransform(1, 'dolly-in', 'single');
  assert.equal(dollyStart.scale1, 1);
  assert.ok(dollyEnd.scale1 > 1.15);

  const pullStart = computeCameraTransform(0, 'pull-out', 'single');
  const pullEnd = computeCameraTransform(1, 'pull-out', 'single');
  assert.ok(pullStart.scale1 > pullEnd.scale1);

  const panStart = computeCameraTransform(0, 'pan-right', 'single');
  const panEnd = computeCameraTransform(1, 'pan-right', 'single');
  assert.ok(panStart.offsetX1 < 0 && panEnd.offsetX1 > 0);

  const transMid = computeCameraTransform(0.5, 'transition', 'transition');
  assert.equal(Math.round((transMid.alpha1 + transMid.alpha2) * 1000) / 1000, 1);
  assert.ok(transMid.alpha2 > 0.4 && transMid.alpha2 < 0.6);
});

test('generateDeterministicParticles produces repeatable particle positions', () => {
  const a = generateDeterministicParticles(12);
  const b = generateDeterministicParticles(12);
  assert.equal(a.length, 12);
  assert.deepEqual(a, b);
});

test('selectPreferredVideoMimeType prioritizes video/mp4 and download filename always ends with .mp4', () => {
  const bothSupported = selectPreferredVideoMimeType(
    (mime) => mime === 'video/webm;codecs=vp9' || mime === 'video/mp4;codecs=avc1.42E01E'
  );
  assert.equal(bothSupported, 'video/mp4;codecs=avc1.42E01E');
  assert.equal(isMp4MimeType(bothSupported), true);

  const onlyWebm = selectPreferredVideoMimeType((mime) => mime === 'video/webm');
  assert.equal(onlyWebm, 'video/webm');
  assert.equal(isMp4MimeType(onlyWebm), false);

  assert.equal(buildMp4DownloadFilename('9:16', 5), 'gentermann-9x16-5s.mp4');
  assert.equal(buildMp4DownloadFilename('16:9', 8), 'gentermann-16x9-8s.mp4');
});

test('getReviewerRigPreset and computeReviewerFrameRect keep head and hand visible on 9:16 and 16:9', () => {
  const female = getReviewerRigPreset('female');
  const male = getReviewerRigPreset('male');

  assert.ok(female.handGripX > 0.5 && female.handGripY > 0.6);
  assert.ok(male.handGripX < 0.5 && male.handGripY > 0.6);
  assert.ok(REVIEWER_ASSET_PATHS.female.endsWith('.jpg'));
  assert.ok(REVIEWER_ASSET_PATHS.male.endsWith('.jpg'));

  const portraitRect = computeReviewerFrameRect(540, 960, 896, 1200, 1);
  assert.equal(portraitRect.isWideExtended, false);
  assert.ok(portraitRect.drawY <= 0 && portraitRect.drawY + portraitRect.drawH >= 960);

  const landscapeRect = computeReviewerFrameRect(960, 540, 896, 1200, 1);
  assert.equal(landscapeRect.isWideExtended, true);
  // Hand grip point stays inside 540px landscape viewport
  const femaleHandY = landscapeRect.drawY + female.handGripY * landscapeRect.drawH;
  assert.ok(femaleHandY > 250 && femaleHandY < 500);
});

test('computeSpeechTempoAndEnvelope and computeSpeechAnimationState drive mouth sync cleanly', () => {
  const sampleRate = 24000;
  // 6 seconds of pulsed speech audio fitted into a 5-second video
  const samples = new Float32Array(sampleRate * 6);
  for (let i = 0; i < samples.length; i += 1) {
    const sec = i / sampleRate;
    const isSpoken = sec > 0.4 && sec < 5.2;
    samples[i] = isSpoken ? Math.sin(sec * 440 * Math.PI * 2) * 0.45 : 0;
  }

  const { audioTempo, envelope } = computeSpeechTempoAndEnvelope(
    samples,
    sampleRate,
    5,
    30
  );
  assert.ok(audioTempo > 1.1 && audioTempo <= 1.42);
  assert.equal(envelope.length, 150);

  const silentAnim = computeSpeechAnimationState(0, envelope, 5);
  const midSpeechAnim = computeSpeechAnimationState(0.5, envelope, 5);
  assert.equal(silentAnim.mouthOpen, 0);
  assert.ok(midSpeechAnim.mouthOpen > 0.4);

  const chunks = splitThaiSubtitleChunks(
    'เซรั่มขวดนี้ช่วยเติมความชุ่มชื้นให้ผิวดูโกลว์ใสและนุ่มเด้งขึ้นทันทีค่ะ',
    28
  );
  assert.ok(chunks.length >= 2);
  for (const chunk of chunks) {
    assert.ok(!/^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(chunk));
  }
});
