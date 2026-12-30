// Progressive explanation and correspondence. Only actual request/SDK/result observations become layers.
import { escape, json } from './panels.ts';
import { correspondingEvent, eventKind } from './continuumModel.ts';
import type { Evidence, Run } from './types.ts';
export function inspection(data: Evidence, run: Run | undefined, index: number, ar: boolean): string {
  const event = run?.events[index]; if (!run || !event) return '';
  const baseline = data.runs.find((row) => row.variant === 'baseline' && row.path === run.path
    && row.protocol === run.protocol && row.mode === run.mode && row.scenario === run.scenario);
  const paired = baseline ? correspondingEvent(run, baseline, index) : -1;
  const fail = run.checks.find((check) => check.status !== 'pass');
  const kind = eventKind(event);
  const explanation = ar ? {
    start: 'بدأ المسجّل هذه الحالة المعزولة.', request: 'هذا هو الطلب المسجّل عند حد الجلسة.',
    text: 'جزء نصّي سجّله قارئ SDK.', tool: 'حدث أداة فعلي؛ الفرع البصري لا يعني تنفيذ الأداة.',
    usage: 'حسابات الرموز كما قرأها SDK. افحصها مقابل التوقع المستقل.',
    finish: 'النتيجة المجمّعة التي استُخدمت في التحقق المستقل.', error: 'فشل مسجّل في مسار القراءة.', sdk: 'حدث فعلي من قارئ SDK.',
  } : {
    start: 'The recorder began this isolated scenario.', request: 'The actual request observed at the session boundary.',
    text: 'A text fragment observed by the SDK reader.', tool: 'An observed tool event. Its branch does not imply tool execution.',
    usage: 'Token accounting as read by the SDK. Compare it with the independent expectation.',
    finish: 'The accumulated result used by the independent checks.', error: 'A recorded failure in the reader path.', sdk: 'An actual SDK reader event.',
  };
  const layers = [
    { label: ar ? 'طلب الجلسة' : 'Session request', index: run.events.findIndex((e) => e.type.includes('request')) },
    { label: ar ? 'قراءة SDK' : 'SDK observation', index: run.events.findIndex((e) => e.type === 'sdk.event' || e.type === 'sdk.response') },
    { label: ar ? 'نتيجة مجمّعة' : 'Accumulated result', index: run.events.findIndex((e) => e.type === 'run.finish' || e.type === 'run.error') },
  ].filter((layer) => layer.index >= 0);
  const relevant = fail && ['usage', 'finish', 'error'].includes(kind);
  return `<section class="inspection-story"><span class="micro-label">${escape(event.type)}</span><p>${explanation[kind]}</p>
    <div class="transformation-layers" aria-label="${ar ? 'طبقات مسجّلة' : 'Recorded layers'}">${layers.map((layer, i) =>
      `<button data-inspect-layer="${layer.index}" aria-pressed="${layer.index === index}"><span>0${i + 1}</span>${layer.label} ↗</button>`).join('')}</div>
    ${relevant ? `<div class="finding"><strong>${ar ? 'توقع مخالف' : 'Violated expectation'} · ${escape(fail.id)}</strong>
      <p>${ar ? 'نتيجة طفرة تجريبية مضبوطة، وليست عيبًا حاليًا.' : 'Controlled experiment result. No current product defect is claimed.'}</p>
      <div class="expected-observed"><div><span>${ar ? 'المتوقع' : 'EXPECTED'}</span><pre dir="ltr">${escape(json(fail.expected))}</pre></div>
      <div><span>${ar ? 'الملاحظ' : 'OBSERVED'}</span><pre dir="ltr">${escape(json(fail.actual))}</pre></div></div></div>` : ''}
    ${paired >= 0 && baseline ? `<details class="paired-event"><summary>${ar ? 'الحدث المقابل في الأساس' : 'Corresponding baseline event'} ↗</summary>
      <p>${ar ? 'مطابقة نوع الحدث وترتيبه، وليست مطابقة زمن أو معرّف.' : 'Matched by event type and occurrence, not timestamp or generated identifier.'}</p>
      <pre dir="ltr">${escape(json(baseline.events[paired]))}</pre></details>` : `<p>${ar ? 'لا يوجد حدث أساس مقابل.' : 'No corresponding baseline event.'}</p>`}
    <div class="test-references">${run.protocol === 'anthropic' && ['counted-text-and-tools', 'english-text-and-tools'].includes(run.scenario) ? `<a href="cached-usage-test.txt" target="_blank" rel="noopener">${ar ? 'مرجع اختبار الحساب' : 'Accounting regression test'} ↗</a>` : ''}
      <a href="https://github.com/tensorpass/aiconnect/blob/${data.source.commit}/packages/core/src/wireProtocols/${run.protocol === 'anthropic' ? 'anthropicMessages.ts' : run.protocol === 'gemini' ? 'geminiContents.ts' : run.protocol === 'responses' ? 'openAiResponses.ts' : 'openAiChat.ts'}" target="_blank" rel="noopener">${ar ? 'مصدر المحوّل' : 'Adapter source'} ↗</a></div>
  </section>`;
}
