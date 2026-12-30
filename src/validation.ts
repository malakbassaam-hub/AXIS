// Imported evidence is untrusted data. Validate shape and work limits before rendering it as text.
import type { Evidence } from './types.ts';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_DURATION_MS = 24 * 60 * 60 * 1_000; // One-day ceiling for a single imported recording.
const fail = (message: string): never => { throw new Error(`Invalid evidence: ${message}`); };
const record = (value: unknown): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail('expected an object');
  return value as Record<string, unknown>;
};
function text(value: unknown, max = 100_000): asserts value is string {
  if (typeof value !== 'string' || value.length > max) fail('invalid or oversized text');
}
function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) fail('invalid or oversized list');
  return value as unknown[];
}
function number(value: unknown): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) fail('invalid number');
}
function oneOf(value: unknown, values: string[]): void {
  if (typeof value !== 'string' || !values.includes(value)) fail('unknown category');
}
function bounded(value: unknown, depth = 0): void {
  if (depth > 32) fail('payload nesting exceeds 32 levels');
  if (typeof value === 'string') text(value);
  else if (typeof value === 'number' && !Number.isFinite(value)) fail('nonfinite payload');
  else if (Array.isArray(value)) list(value, 10_000).forEach((item) => bounded(item, depth + 1));
  else if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value);
    if (entries.length > 1_000) fail('too many payload keys');
    entries.forEach(([key, item]) => { text(key, 1_000); bounded(item, depth + 1); });
  }
}
function reasons(value: unknown): void {
  list(value, 100).forEach((item) => {
    const row = record(item); text(row.name, 1_000); text(row.reason, 10_000);
  });
}

export function validateEvidence(value: unknown): Evidence {
  bounded(value);
  const data = record(value);
  if (data.schemaVersion !== 1 && data.schemaVersion !== 2) fail('unsupported schema version');
  text(data.generatedAt, 100);
  if (!Number.isFinite(Date.parse(data.generatedAt as string))) fail('invalid generation date');
  const source = record(data.source);
  ['repository', 'commit', 'version', 'node'].forEach((key) => text(source[key], 1_000));
  if (!/^[a-f\d]{40}$/i.test(String(source.commit))) fail('source commit must be a full SHA');
  const scope = record(data.scope);
  if (scope.kind !== 'recorded-scripted') fail('unsupported execution scope');
  text(scope.description, 10_000);
  list(scope.limitations, 100).forEach((item) => text(item, 10_000));
  const ids = new Set<string>();
  let totalEvents = 0;
  list(data.runs, 512).forEach((item) => {
    const run = record(item);
    text(run.id, 200);
    if (ids.has(String(run.id))) fail('duplicate run ID');
    ids.add(String(run.id));
    oneOf(run.scenario, ['missing-usage', 'counted-text-and-tools', 'english-missing-usage', 'english-text-and-tools']);
    oneOf(run.path, ['wallet', 'web-account']);
    oneOf(run.protocol, ['chat', 'responses', 'anthropic', 'gemini']);
    oneOf(run.mode, ['whole', 'stream']);
    oneOf(run.variant, ['baseline', 'anthropic-missing-usage', 'responses-usage-details', 'anthropic-cache-accounting']);
    oneOf(run.status, ['pass', 'fail', 'error']);
    number(run.durationMs);
    if (run.durationMs > MAX_DURATION_MS) fail('run duration exceeds one day');
    let previous = 0;
    list(run.events, 5_000).forEach((entry) => {
      const event = record(entry); number(event.t); text(event.type, 200);
      if ((event.t as number) < previous) fail('event timestamps are out of order');
      previous = event.t as number;
      totalEvents += 1;
    });
    if (previous > (run.durationMs as number) + 1) fail('event extends beyond run duration');
    const checkIds = new Set<string>();
    list(run.checks, 100).forEach((entry) => {
      const check = record(entry); text(check.id, 200); text(check.detail, 10_000);
      if (checkIds.has(check.id)) fail('duplicate check ID');
      checkIds.add(check.id);
      oneOf(check.status, ['pass', 'fail', 'error']);
    });
    if (run.error !== undefined) {
      const error = record(run.error); text(error.name, 200); text(error.message, 10_000);
    }
    if (run.result !== undefined) record(run.result);
  });
  if (totalEvents > 80_000) fail('more than 80,000 events');
  list(data.mutations, 8).forEach((item) => {
    const mutation = record(item);
    ['id', 'title', 'description'].forEach((key) => text(mutation[key], 10_000));
    if (mutation.historicalFixCommit !== undefined) text(mutation.historicalFixCommit, 100);
    if (mutation.kind !== undefined) oneOf(mutation.kind, ['historical', 'deliberate']);
  });
  const coverage = record(data.coverage); number(coverage.applicable);
  reasons(coverage.notApplicable); reasons(coverage.knownGaps);
  if (data.security !== undefined) {
    const security = record(data.security); text(security.scope, 10_000); text(security.log);
    list(security.tests, 100).forEach((item) => {
      const check = record(item); text(check.name, 1_000); text(check.status, 100);
    });
    if (security.observationMethod !== undefined) text(security.observationMethod, 10_000);
    if (security.observedAt !== undefined) text(security.observedAt, 100);
    if (security.observations !== undefined) {
      const observationIds = new Set<unknown>();
      list(security.observations, 3).forEach((item) => {
        const observation = record(item);
        oneOf(observation.id, ['deny-trust', 'approve-ask', 'stop-pending']);
        if (observationIds.has(observation.id)) fail('duplicate security observation ID');
        observationIds.add(observation.id);
        text(observation.test, 1_000); number(observation.providerRequests);
        if (!Number.isInteger(observation.providerRequests)) fail('provider request count is not an integer');
        list(observation.mcpMethods, 100).forEach((method) => text(method, 100));
        list(observation.mcpCalls, 20).forEach((entry) => { text(record(entry).name, 200); });
        list(observation.executedArguments, 20);
      });
    }
  }
  return data as unknown as Evidence;
}

