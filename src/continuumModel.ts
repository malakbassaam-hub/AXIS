// Curves interpolate between recorded observations; they are not additional events.
import type { Run, TraceEvent } from './types.ts';
export type EventKind = 'start' | 'request' | 'text' | 'tool' | 'usage' | 'finish' | 'error' | 'sdk';
export interface FabricPoint { x: number; y: number; z: number; width: number; kind: EventKind; index: number; t: number }
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value)
  ? value as Record<string, unknown> : {};
export function eventKind(event: TraceEvent): EventKind {
  const p = record(event.payload); const delta = record(p.delta); const block = record(p.content_block);
  const text = String(p.type ?? '');
  if (event.type.includes('error')) return 'error';
  if (event.type === 'run.start') return 'start';
  if (event.type.includes('request')) return 'request';
  if (event.type === 'run.finish') return 'finish';
  if (p.usage || record(p.message).usage || record(p.response).usage || p.usageMetadata) return 'usage';
  if (text.includes('tool') || text.includes('function') || delta.tool_calls || delta.function_call
    || delta.type === 'input_json_delta' || block.type === 'tool_use' || JSON.stringify(p).includes('functionCall')) return 'tool';
  if (delta.text || delta.content || text.includes('text') || p.text) return 'text';
  return 'sdk';
}
export function fabricPoints(run: Run, layer: number, _duration: number): FabricPoint[] {
  const failed = run.checks.some((check) => check.status !== 'pass');
  return run.events.map((event, index) => {
    const kind = eventKind(event); const u = index / Math.max(1, run.events.length - 1);
    const elevation = ({ start: 0, request: 0.12, text: 0.24, tool: 0.8, usage: 0.45, finish: 0, error: 1, sdk: 0.12 })[kind];
    const divergence = failed && (kind === 'finish' || kind === 'error') ? 1.45 : 0;
    // Event order is spatial, exact time stays in t/playback. The arch is an explicitly schematic optical scaffold.
    return { x: -6 + 12 * u, y: 0.3 + Math.sin(u * Math.PI) * 0.9 + elevation + divergence,
      z: (layer - 1.5) * 1.25 + Math.sin(u * Math.PI * 2 + layer * 1.6) * 0.9,
      width: Math.min(0.4, 0.12 + Math.log2(1 + JSON.stringify(event.payload ?? null).length) * 0.022), kind, index, t: event.t };
  });
}
export function correspondingEvent(run: Run, baseline: Run, index: number): number {
  const target = run.events[index]; if (!target) return -1;
  const signature = (event: TraceEvent) => `${event.type}|${String(record(event.payload).type ?? '')}`;
  const key = signature(target);
  const ordinal = run.events.slice(0, index + 1).filter((event) => signature(event) === key).length - 1;
  return baseline.events.map((event, i) => signature(event) === key ? i : -1).filter((i) => i >= 0)[ordinal] ?? -1;
}
export function playbackOrdinal(run: Run, time: number): number {
  const next = run.events.findIndex((event) => event.t > time);
  if (next < 0) return Math.max(0, run.events.length - 1);
  if (next === 0) return -0.1;
  const previous = next - 1;
  return previous + (time - run.events[previous].t) / Math.max(0.001, run.events[next].t - run.events[previous].t);
}
