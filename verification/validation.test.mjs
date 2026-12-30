// Real recorder compatibility and bounded rejection of untrusted imported artifacts.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { MAX_FILE_BYTES, validateEvidence } from '../src/validation.ts';

const source = await readFile(new URL('../public/evidence.json', import.meta.url), 'utf8');
const artifact = () => JSON.parse(source);

test('the complete actual bundled recorder artifact passes the importer', () => {
  const data = artifact();
  assert.ok(Buffer.byteLength(source) < MAX_FILE_BYTES);
  assert.equal(validateEvidence(data), data);
  assert.equal(data.runs.length, 256);
});

test('excessive payload nesting is rejected without modifying a current artifact', () => {
  const current = artifact();
  const candidate = artifact();
  let payload = 'bounded synthetic marker';
  for (let depth = 0; depth < 40; depth += 1) payload = { nested: payload };
  candidate.runs[0].events[0].payload = payload;
  assert.throws(() => validateEvidence(candidate), /nesting exceeds 32/);
  assert.equal(validateEvidence(current), current);
});

test('duplicate run IDs and invalid categories are rejected', () => {
  const duplicate = artifact();
  duplicate.runs[1].id = duplicate.runs[0].id;
  assert.throws(() => validateEvidence(duplicate), /duplicate run ID/);
  const category = artifact();
  category.runs[0].variant = 'live-unverified';
  assert.throws(() => validateEvidence(category), /unknown category/);
});

test('observed security counts stay bounded and require known case IDs', () => {
  const data = artifact();
  assert.deepEqual(data.security.observations.map((entry) => entry.mcpCalls.length), [0, 1, 0]);
  const invalid = artifact();
  invalid.security.observations[0].providerRequests = -1;
  assert.throws(() => validateEvidence(invalid), /invalid number/);
  const unknown = artifact();
  unknown.security.observations[0].id = 'unrecorded-live-case';
  assert.throws(() => validateEvidence(unknown), /unknown category/);
});


test('imported recordings reject excessive timelines before playback', () => {
  const data = artifact(); data.runs[0].durationMs = 1e100;
  assert.throws(() => validateEvidence(data), /duration exceeds/);
});
test('check identities cannot ambiguously target two assertions in one run', () => {
  const data = artifact(); data.runs[0].checks.push({...data.runs[0].checks[0]});
  assert.throws(() => validateEvidence(data), /duplicate check ID/);
});
test('security observations cannot overwrite a known case identity', () => {
  const data = artifact(); data.security.observations[1].id = data.security.observations[0].id;
  assert.throws(() => validateEvidence(data), /duplicate security observation ID/);
});
