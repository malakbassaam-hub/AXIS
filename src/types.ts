// The bounded artifact format shared by the offline recorder and investigation interface.
export type Protocol = 'chat' | 'responses' | 'anthropic' | 'gemini';
export type Variant = 'baseline' | 'anthropic-missing-usage' | 'responses-usage-details' | 'anthropic-cache-accounting';
export type Status = 'pass' | 'fail' | 'error';
export interface TraceEvent { t: number; type: string; payload: unknown }
export interface SecurityObservation {
  id: 'deny-trust' | 'approve-ask' | 'stop-pending';
  test: string;
  providerRequests: number;
  mcpMethods: string[];
  mcpCalls: { name: string; arguments: unknown }[];
  executedArguments: unknown[];
  continuationResult: unknown;
}
export interface Check { id: string; status: Status; expected: unknown; actual: unknown; detail: string }
export interface Run {
  id: string;
  scenario: 'missing-usage' | 'counted-text-and-tools' | 'english-missing-usage' | 'english-text-and-tools';
  path: 'wallet' | 'web-account';
  protocol: Protocol;
  mode: 'whole' | 'stream';
  variant: Variant;
  events: TraceEvent[];
  durationMs: number;
  result?: { text: string; toolCalls: unknown; finish: unknown; usage: unknown };
  checks: Check[];
  status: Status;
  error?: { name: string; message: string };
}
export interface Evidence {
  schemaVersion: 1 | 2;
  exportSelection?: { profile: string; method: string };
  generatedAt: string;
  source: { repository: string; commit: string; version: string; node: string };
  scope: { kind: 'recorded-scripted'; description: string; limitations: string[] };
  runs: Run[];
  mutations: { id: Variant; title: string; historicalFixCommit?: string; kind?: 'historical' | 'deliberate'; description: string }[];
  security?: {
    tests: { name: string; status: string }[];
    scope: string;
    log: string;
    observations?: SecurityObservation[];
    observationMethod?: string;
    observedAt?: string;
  };
  coverage: {
    applicable: number;
    notApplicable: { name: string; reason: string }[];
    knownGaps: { name: string; reason: string }[];
  };
}
export interface Selection {
  scenario: Run['scenario']; path: Run['path']; mode: Run['mode']; variant: Variant; protocol: Protocol;
}
export const PROTOCOLS: Protocol[] = ['chat', 'responses', 'anthropic', 'gemini'];
export const PROTOCOL_NAMES: Record<Protocol, string> = {
  chat: 'OpenAI Chat', responses: 'OpenAI Responses', anthropic: 'Anthropic', gemini: 'Gemini',
};

