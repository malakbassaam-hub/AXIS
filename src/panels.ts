// Escaped evidence views. Imported values are never used as markup, URLs, styles or executable behavior.
import type { Copy } from './locale.ts';
import { PROTOCOL_NAMES } from './types.ts';
import type { Check, Evidence, Run, Selection, Status } from './types.ts';
import { securityObservations } from './securityPanels.ts';

export const escape = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g,
  (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
export const json = (value: unknown): string => JSON.stringify(value ?? null, null, 2);
export const ms = (value: number): string => `${value.toFixed(value < 10 ? 2 : 1)} ms`;
export const status = (value: Status, c: Copy): string => `<span class="status status-${value}"><span aria-hidden="true">${value === 'pass' ? '✓' : value === 'fail' ? '△' : '×'}</span>${c[value]}</span>`;
export const scenarioName = (run: Pick<Run, 'scenario'>, c: Copy): string => run.scenario === 'english-missing-usage' ? c.missing : run.scenario === 'english-text-and-tools' ? c.counted : run.scenario === 'missing-usage' ? c.unicodeMissing : c.unicodeCounted;
export const pathName = (run: Pick<Run, 'path'>, c: Copy): string => run.path === 'wallet' ? c.wallet : c.web;
export const variantName = (run: Pick<Run, 'variant'>, c: Copy): string => run.variant === 'baseline' ? c.baseline
  : run.variant === 'anthropic-missing-usage' ? c.mutationA
    : run.variant === 'anthropic-cache-accounting' ? c.mutationC : c.mutationB;
export function runsFor(data: Evidence, selected: Selection): Run[] {
  return data.runs.filter((run) => run.scenario === selected.scenario && run.path === selected.path
    && run.mode === selected.mode && run.variant === selected.variant)
    .sort((a, b) => ['chat', 'responses', 'anthropic', 'gemini'].indexOf(a.protocol)
      - ['chat', 'responses', 'anthropic', 'gemini'].indexOf(b.protocol));
}
export function lanes(runs: Run[], selected: Run | undefined, c: Copy): string {
  return runs.map((run, i) => `<button class="lane-label ${run.id === selected?.id ? 'selected' : ''}" data-protocol="${run.protocol}" aria-pressed="${run.id === selected?.id}"><span class="lane-number">0${i + 1}</span><span>${PROTOCOL_NAMES[run.protocol]}</span>${status(run.status, c)}</button>`).join('');
}
export function table(runs: Run[], c: Copy): string {
  return `<table><thead><tr><th>Protocol</th><th>t / ms</th><th>Event</th><th>${c.inspector}</th></tr></thead><tbody>${runs.flatMap((run) => run.events.map((event, index) => `<tr><td>${PROTOCOL_NAMES[run.protocol]}</td><td class="mono">${event.t.toFixed(3)}</td><td class="mono">${escape(event.type)}</td><td><button class="table-event" data-run="${escape(run.id)}" data-event="${index}" aria-label="${c.inspector}: ${escape(event.type)}, ${PROTOCOL_NAMES[run.protocol]}, ${ms(event.t)}">↗</button></td></tr>`)).join('')}</tbody></table>`;
}
export function inspector(run: Run | undefined, c: Copy): string {
  if (!run) return `<p class="empty-state">${c.noRun}</p>`;
  return `<div class="inspector-protocol"><span>${PROTOCOL_NAMES[run.protocol]}</span>${status(run.status, c)}</div><p class="inspector-context">${scenarioName(run, c)}<span> / </span>${run.mode === 'stream' ? c.stream : c.whole}</p><code class="run-id" dir="ltr">${escape(run.id)}</code>`;
}
export function eventList(run: Run | undefined, active: number, c: Copy): string {
  if (!run?.events.length) return `<p class="empty-state">${c.noEvents}</p>`;
  return run.events.map((event, index) => `<button class="event-row ${index === active ? 'active' : ''}" data-event-index="${index}" aria-pressed="${index === active}"><span class="event-dot" aria-hidden="true"></span><span class="event-type" dir="ltr">${escape(event.type)}</span><span class="event-t" dir="ltr">${ms(event.t)}</span></button>`).join('');
}
export function checks(run: Run | undefined, c: Copy): string {
  if (!run?.checks.length) return `<p class="empty-state">${c.noChecks}</p>`;
  const ar = document.documentElement.lang === 'ar';
  const meanings: Record<string, string> = ar ? {text:'سلامة النص وUnicode',toolCalls:'بنية الأدوات ومعاملاتها',finish:'سبب اكتمال الإجابة',usage:'حساب الرموز', 'sdk-parse':'اكتمال قراءة SDK'}
    : {text:'Text & Unicode fidelity',toolCalls:'Tool structure & arguments',finish:'Completion semantics',usage:'Token accounting','sdk-parse':'SDK reader completion'};
  return run.checks.map((check,index) => `<details class="check-card ${check.status !== 'pass' ? 'check-failed' : ''}" data-check="${escape(check.id)}" ${check.status !== 'pass' ? 'open' : ''}>
    <summary><span class="check-number">0${index+1}</span><strong>${escape(check.id)}</strong><span class="check-meaning">${escape(meanings[check.id]??check.id)}</span>${status(check.status,c)}<span class="expectation-toggle" aria-hidden="true"></span></summary>
    <div class="expectation-body"><p>${escape(check.detail)}</p>
    ${check.id==='text' && /[\u0600-\u06ff]/.test(json(check.expected)) ? `<p class="fixture-note">${ar ? 'هذا نص عربي مقصود في بيانات الاختبار، وليس خطأ ترجمة. السيناريو: ' : 'This Arabic sample is intentional test data, not an interface translation error. Scenario: '}${scenarioName(run,c)}. ${ar ? 'يتحقق من حفظ Unicode في قارئ SDK. لا تغيّر لغة الواجهة الدليل الخام.' : 'It checks Unicode preservation in the SDK reader. Interface language does not alter the raw evidence.'}</p>`:''}
    <div class="expectation-values"><div class="check-value"><span>${c.expected}</span><pre dir="auto">${escape(json(check.expected))}</pre></div><div class="check-value"><span>${c.observed}</span><pre dir="auto">${escape(json(check.actual))}</pre></div></div>
    <div class="test-references"><code dir="ltr">${escape(run.id)}</code>${run.protocol==='anthropic'&&check.id==='usage' ? `<a href="cached-usage-test.txt" target="_blank" rel="noopener">${ar?'مرجع اختبار الحساب':'Accounting test source'} ↗</a>`:''}</div></div></details>`).join('');
}
export function selectedAssertion(check: Check, c: Copy): string {
  return `<section class="selected-assertion"><strong>${escape(check.id)} · ${c.checks}</strong>${status(check.status,c)}<div class="expected-observed"><div><span>${c.expected}</span><pre dir="auto">${escape(json(check.expected))}</pre></div><div><span>${c.observed}</span><pre dir="auto">${escape(json(check.actual))}</pre></div></div></section>`;
}
function resultCard(run: Run | undefined, title: string, c: Copy): string {
  if (!run) return `<div class="comparison-card"><h3>${title}</h3><p>${c.noRun}</p></div>`;
  return `<div class="comparison-card"><div><h3>${title}</h3>${status(run.status, c)}</div><p>${variantName(run, c)}</p><code dir="ltr">${escape(run.id)}</code><div class="comparison-output"><pre dir="ltr">${escape(json(run.result ?? run.error))}</pre></div><span class="comparison-checks">${run.checks.filter((check) => check.status === 'pass').length} / ${run.checks.length} ${c.checks}</span></div>`;
}
export function comparison(data: Evidence, run: Run | undefined, c: Copy): string {
  if (!run) return `<p>${c.noRun}</p>`;
  const base = data.runs.find((row) => row.scenario === run.scenario && row.path === run.path
    && row.protocol === run.protocol && row.mode === run.mode && row.variant === 'baseline');
  const mutation = data.mutations.find((item) => item.id === run.variant);
  return `<div class="comparison-grid">${resultCard(base, c.baselineLabel, c)}<div class="comparison-axis" aria-hidden="true">⟷</div>${resultCard(run, c.selectedLabel, c)}</div>${contractDifferences(base, run, c)}${run.variant !== 'baseline' ? `<div class="mutation-note"><span class="status status-fail">△ ${mutation?.kind === 'deliberate' ? c.deliberateMutation : c.historicalMutation}</span><p>${escape(mutation?.description ?? c.noMutation)}</p>${mutation?.historicalFixCommit ? `<span class="mono">Historical fix: ${escape(mutation.historicalFixCommit)}</span>` : ''}</div>` : ''}`;
}
function contractDifferences(base: Run | undefined, selected: Run, copy: Copy): string {
  const differences = selected.checks.filter((check) => {
    const baseline = base?.checks.find((candidate) => candidate.id === check.id);
    return !baseline || json(baseline.actual) !== json(check.actual) || baseline.status !== check.status;
  });
  if (!differences.length) return `<p class="comparison-match">${copy.matchesBaseline}</p>`;
  return `<section class="contract-diff"><h4>${copy.contractDiff}</h4><p>${copy.changedContract}</p>
    ${differences.map((check) => `<div class="diff-row"><strong>${escape(check.id)}</strong>
      <div class="diff-value"><span>${copy.baselineLabel}</span><pre dir="ltr">${escape(json(base?.checks.find((item) => item.id === check.id)?.actual ?? (check.id === 'sdk-parse' && base?.status === 'pass' ? copy.sdkCompleted : null)))}</pre></div>
      <div class="diff-value"><span>${copy.selectedLabel}</span><pre dir="ltr">${escape(json(check.actual))}</pre></div></div>`).join('')}</section>`;
}
export function matrix(data: Evidence, filter: string, c: Copy): string {
  const rows = data.runs.filter((run) => filter === 'all' || (filter === 'failures'
    ? run.status !== 'pass' : run.variant === 'baseline'));
  return `<table><caption>${rows.length} ${c.rows}</caption><thead><tr><th>${c.scenario}</th><th>${c.path}</th><th>Protocol</th><th>${c.mode}</th><th>${c.variant}</th><th>Status</th><th>${c.inspector}</th></tr></thead><tbody>${rows.map((run) => `<tr><td>${scenarioName(run, c)}</td><td>${pathName(run, c)}</td><td class="protocol-cell">${PROTOCOL_NAMES[run.protocol]}</td><td>${run.mode === 'stream' ? c.stream : c.whole}</td><td>${variantName(run, c)}</td><td>${status(run.status, c)}</td><td><button class="table-event" data-open-run="${escape(run.id)}" aria-label="${c.inspector}: ${escape(run.id)}">↗</button></td></tr>`).join('')}</tbody></table>`;
}
export function matrixSummary(data: Evidence, c: Copy): string {
  const base = data.runs.filter((run) => run.variant === 'baseline');
  const failedMutants = data.runs.filter((run) => run.variant !== 'baseline' && run.status !== 'pass');
  return `<div><strong>${base.filter((run) => run.status === 'pass').length}<span> / ${base.length}</span></strong><span>${c.baselineCells} · ${c.pass}</span></div><div><strong>${failedMutants.length}</strong><span>${c.mutationCells} · ${c.fail}</span></div><div><strong>${data.coverage.knownGaps.length}</strong><span>${c.known}</span></div><div><strong>${data.coverage.notApplicable.length}</strong><span>${c.na}</span></div>`;
}
export function security(data: Evidence, c: Copy): string {
  if (!data.security) return `<p class="empty-state">${c.noSecurity}</p>`;
  return securityObservations(data, c)
    + `<details class="security-log"><summary>${c.rawEvidence} · ${data.security.tests.length} ${c.checks}</summary>${data.security.tests.map((check) => `<p lang="en" dir="ltr">${escape(check.status)} · ${escape(check.name)}</p>`).join('')}</details>`
    + `<details class="security-log"><summary>${c.showLog} ↗</summary><pre dir="ltr">${escape(data.security.log)}</pre></details>`;
}
export function provenance(data: Evidence, c: Copy): string {
  return `<dl><div><dt>${c.commit}</dt><dd><a class="mono source-link" href="https://github.com/tensorpass/aiconnect/tree/${data.source.commit}" target="_blank" rel="noopener noreferrer">${escape(data.source.commit.slice(0, 12))} ↗</a></dd></div><div><dt>${c.version}</dt><dd class="mono">${escape(data.source.version)}</dd></div><div><dt>${c.node}</dt><dd class="mono">${escape(data.source.node)}</dd></div><div><dt>${c.generated}</dt><dd class="mono">${escape(data.generatedAt)}</dd></div></dl><p class="provenance-description">${escape(data.scope.description)}</p>`;
}
export function limitations(data: Evidence, c: Copy): string {
  const reasons = (rows: { name: string; reason: string }[]) => rows.map((row) => `<li><strong>${escape(row.name)}</strong><p>${escape(row.reason)}</p></li>`).join('');
  return `<ul class="scope-list">${data.scope.limitations.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>${data.coverage.knownGaps.length ? `<h3>${c.known}</h3><ul class="reason-list">${reasons(data.coverage.knownGaps)}</ul>` : ''}${data.coverage.notApplicable.length ? `<h3>${c.na}</h3><ul class="reason-list">${reasons(data.coverage.notApplicable)}</ul>` : ''}`;
}
