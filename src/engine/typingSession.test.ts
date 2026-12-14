import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSession,
  extractTypingKeyFromEvent,
  processTypingInput,
} from './typingSession';

test('Strict Mode blocks cursor on wrong key until correct key is pressed', () => {
  let state = createInitialSession('af');

  // Wrong key 's' instead of 'a'
  state = processTypingInput(state, 's', true, 1000);
  assert.equal(state.cursor, 0);
  assert.equal(state.blockedWrongKey, 's');
  assert.equal(state.blockedErrorCount, 1);
  assert.equal(state.records.length, 1);
  assert.equal(state.records[0].correct, false);
  assert.equal(state.records[0].isFirstAttempt, true);

  // Correct key 'a' clears block and advances cursor (recovery hit marked isFirstAttempt: false)
  state = processTypingInput(state, 'a', true, 1180);
  assert.equal(state.cursor, 1);
  assert.equal(state.blockedWrongKey, null);
  assert.equal(state.status, 'active');
  assert.equal(state.records[1].correct, true);
  assert.equal(state.records[1].isFirstAttempt, false);

  // Final key 'f' finishes drill with clean first-attempt latency recorded
  state = processTypingInput(state, 'f', true, 1340);
  assert.equal(state.cursor, 2);
  assert.equal(state.status, 'finished');
  assert.equal(state.records[2].latencyMs, 160);
  assert.equal(state.records[2].prevKey, 'a');
  assert.equal(state.records[2].isFirstAttempt, true);
});

test('Non-Strict Mode advances cursor on mistake and supports Backspace', () => {
  let state = createInitialSession('jl');

  state = processTypingInput(state, 'k', false, 1000);
  assert.equal(state.cursor, 1);
  assert.equal(state.typedChars[0], 'k');
  assert.equal(state.records[0].correct, false);

  state = processTypingInput(state, 'Backspace', false, 1100);
  assert.equal(state.cursor, 0);
  assert.equal(state.typedChars.length, 0);

  state = processTypingInput(state, 'j', false, 1200);
  state = processTypingInput(state, 'l', false, 1350);
  assert.equal(state.status, 'finished');
});

test('extractTypingKeyFromEvent handles Windows AltGr, macOS Option, modifiers, and OS shortcuts', () => {
  // Standalone modifier keys must be ignored
  for (const mod of ['Alt', 'AltGraph', 'Control', 'Shift', 'Meta', 'Dead']) {
    assert.equal(
      extractTypingKeyFromEvent({ key: mod, ctrlKey: false, altKey: mod === 'Alt', metaKey: false }),
      null,
      `Modifier "${mod}" should return null`
    );
  }

  // Windows AltGr (Ctrl + Alt + L => ł)
  assert.equal(
    extractTypingKeyFromEvent({
      key: 'ł',
      ctrlKey: true,
      altKey: true,
      metaKey: false,
      getModifierState: (m) => m === 'AltGraph',
    }),
    'ł'
  );

  // macOS Option (Alt + A => ą)
  assert.equal(
    extractTypingKeyFromEvent({
      key: 'ą',
      ctrlKey: false,
      altKey: true,
      metaKey: false,
    }),
    'ą'
  );

  // OS shortcuts must still be ignored
  assert.equal(
    extractTypingKeyFromEvent({ key: 'c', ctrlKey: true, altKey: false, metaKey: false }),
    null
  );
  assert.equal(
    extractTypingKeyFromEvent({ key: 'r', ctrlKey: false, altKey: false, metaKey: true }),
    null
  );
});

test('Strict Mode accepts Polish diacritics without penalizing standalone Alt/AltGraph/Shift presses', () => {
  let state = createInitialSession('żółw');

  // Press standalone modifiers before 'ż'
  state = processTypingInput(state, 'AltGraph', true, 1000);
  state = processTypingInput(state, 'Alt', true, 1020);
  state = processTypingInput(state, 'Control', true, 1030);
  state = processTypingInput(state, 'Dead', true, 1040);
  assert.equal(state.cursor, 0);
  assert.equal(state.blockedWrongKey, null);
  assert.equal(state.blockedErrorCount, 0);
  assert.equal(state.records.length, 0);

  // Type Polish diacritics cleanly with modifiers in between
  state = processTypingInput(state, 'ż', true, 1100);
  state = processTypingInput(state, 'Alt', true, 1180);
  state = processTypingInput(state, 'ó', true, 1260);
  state = processTypingInput(state, 'AltGraph', true, 1340);
  state = processTypingInput(state, 'ł', true, 1430);
  state = processTypingInput(state, 'Shift', true, 1500);
  state = processTypingInput(state, 'w', true, 1590);

  assert.equal(state.status, 'finished');
  assert.equal(state.cursor, 4);
  assert.equal(state.blockedErrorCount, 0);
  assert.equal(state.records.length, 4);
  assert.ok(state.records.every((r) => r.correct && r.isFirstAttempt));
});

