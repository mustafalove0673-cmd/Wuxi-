import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatClockTime,
  formatUsdBalance,
  stepLiveBalance,
  parseVoiceCommand,
  shouldAutoRestartRecognition,
  resolveMobileSwipeSystem,
  getSystemConfig,
  clampParallaxOffset,
} from './themeState';

test('formatClockTime pads single-digit hours, minutes, and seconds', () => {
  const sampleDate = new Date(2026, 11, 1, 5, 7, 9);
  const result = formatClockTime(sampleDate);
  assert.equal(result.hours, '05');
  assert.equal(result.minutes, '07');
  assert.equal(result.seconds, '09');
  assert.equal(result.formatted, '05:07:09');
});

test('formatUsdBalance formats dollar balance with $ symbol and two decimals', () => {
  assert.equal(formatUsdBalance(14820.5), '$14,820.50');
  assert.equal(formatUsdBalance(0), '$0.00');
  assert.equal(formatUsdBalance(-50), '$0.00');
});

test('stepLiveBalance computes bounded positive live balance ticks', () => {
  const next = stepLiveBalance(14820.5, 1);
  assert.equal(typeof next, 'number');
  assert.ok(next >= 100);
  assert.notEqual(next, 14820.5);
});

test('parseVoiceCommand switches to Sistem 1 or Sistem 2 from Turkish phrases', () => {
  assert.equal(parseVoiceCommand("Sistem 1'e geç"), '1');
  assert.equal(parseVoiceCommand("Sistem 2'ye geç"), '2');
  assert.equal(parseVoiceCommand('sistem bir aç'), '1');
  assert.equal(parseVoiceCommand('sistem ikiye geç'), '2');
  assert.equal(parseVoiceCommand('ikinci sisteme geç'), '2');
  assert.equal(parseVoiceCommand('birinci sistem'), '1');
  assert.equal(parseVoiceCommand("2'ye geç"), '2');
  assert.equal(parseVoiceCommand("1'e geç"), '1');
  assert.equal(parseVoiceCommand('merhaba hava güzel'), null);
  assert.equal(parseVoiceCommand(''), null);
});

test('parseVoiceCommand resolves latest command in continuous transcript', () => {
  assert.equal(parseVoiceCommand("sistem 1'e geç sonra sistem 2'ye geç"), '2');
  assert.equal(parseVoiceCommand("sistem 2'ye geç hayır sistem 1'e geç"), '1');
});

test('getSystemConfig returns distinct configs for Sistem 1 and Sistem 2', () => {
  const sys1 = getSystemConfig('1');
  const sys2 = getSystemConfig('2');
  assert.equal(sys1.label, 'Sistem 1');
  assert.equal(sys2.label, 'Sistem 2');
  assert.notEqual(sys1.videoFilter, sys2.videoFilter);
});

test('clampParallaxOffset safely bounds normalized pointer coordinates', () => {
  assert.equal(clampParallaxOffset(0.5, 20), 10);
  assert.equal(clampParallaxOffset(2.5, 20), 20);
  assert.equal(clampParallaxOffset(-3, 15), -15);
  assert.equal(clampParallaxOffset(Number.NaN, 20), 0);
});

test('shouldAutoRestartRecognition keeps 24/7 listening alive across normal end and transient errors', () => {
  assert.deepEqual(shouldAutoRestartRecognition(null, false), {
    shouldRestart: true,
    delayMs: 250,
    statusMessage: null,
  });
  assert.deepEqual(shouldAutoRestartRecognition('no-speech', false), {
    shouldRestart: true,
    delayMs: 250,
    statusMessage: null,
  });
  assert.deepEqual(shouldAutoRestartRecognition('network', false), {
    shouldRestart: true,
    delayMs: 1500,
    statusMessage: '7/24 Dinleniyor...',
  });
  assert.deepEqual(shouldAutoRestartRecognition('not-allowed', false), {
    shouldRestart: false,
    delayMs: 0,
    statusMessage: 'Mikrofon izni bekleniyor',
  });
  assert.deepEqual(shouldAutoRestartRecognition(null, true), {
    shouldRestart: false,
    delayMs: 0,
    statusMessage: '',
  });
});

test('resolveMobileSwipeSystem switches systems cleanly on horizontal mobile swipe', () => {
  assert.equal(resolveMobileSwipeSystem(-75, '1'), '2');
  assert.equal(resolveMobileSwipeSystem(-75, '2'), null);
  assert.equal(resolveMobileSwipeSystem(75, '2'), '1');
  assert.equal(resolveMobileSwipeSystem(75, '1'), null);
  assert.equal(resolveMobileSwipeSystem(-20, '1'), null);
  assert.equal(resolveMobileSwipeSystem(Number.NaN, '1'), null);
});

test('parseViewVoiceCommand detects Ana Sayfa and Grafik Turkish phrases', async () => {
  const { parseViewVoiceCommand } = await import('./themeState');
  assert.equal(parseViewVoiceCommand('ana sayfaya geç'), 'focus');
  assert.equal(parseViewVoiceCommand('ana sayfa aç'), 'focus');
  assert.equal(parseViewVoiceCommand('grafiğe geç'), 'chart');
  assert.equal(parseViewVoiceCommand('grafik'), 'chart');
  assert.equal(parseViewVoiceCommand('selam'), null);
});
