// The read-only investigation controller. It loads actual recorded artifacts and never contacts a model or wallet.
import './style.css';
import './evidencePanels.css';
import './observatory.css';
import './continuum.css';
import './aurora.css';
import './livingNexus.css';
import { copy } from './locale.ts';
import type { Locale } from './locale.ts';
import { layout, pauseIcon, playIcon } from './layout.ts';
import { inspection } from './inspection.ts';
import { revelation } from './revelation.ts';
import { fieldValue } from './nexusModel.ts';
import { showIntegrityReport } from './integrityReport.ts';
import { evidenceProfile, isEnglishScenario } from './evidenceProfile.ts';
import * as panels from './panels.ts';
import type { Evidence, Run, Selection } from './types.ts';
import type { Observatory } from './scene.ts';
import { MAX_FILE_BYTES, validateEvidence } from './validation.ts';

const root = document.querySelector<HTMLDivElement>('#app')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let locale: Locale = 'en';
let data: Evidence | undefined;
let imported = false;
let scene: Observatory | undefined;
let sceneLoading = false;
let sceneUnavailable = false;
let view: '3d' | '2d' = reducedMotion.matches ? '2d' : '3d';
let selection: Selection = {
  scenario: 'english-text-and-tools', path: 'web-account', mode: 'stream', variant: 'baseline', protocol: 'chat',
};
let eventIndex = 0;
let progress = 1;
let playing = false;
let frame = 0;
let previousFrame = 0;
let matrixFilter = 'baseline';
let space = 'observatory';
let isolated = false;
let denseRecording = false;
let visualSelection = false;
let focusedCheck: string | undefined;
let ambientEnabled = !reducedMotion.matches;
const element = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const activeRuns = (): Run[] => data ? panels.runsFor(data, selection) : [];
const activeRun = (): Run | undefined => activeRuns().find((run) => run.protocol === selection.protocol);
const maxDuration = (): number => Math.max(0.001, ...activeRuns().map((run) => run.durationMs));
const playbackDuration = (): number => Math.max(6_000, maxDuration() * 20);

function message(text: string, error = false): void {
  const target = element('message');
  target.textContent = text;
  target.hidden = !text;
  target.classList.toggle('message-error', error);
}
function pause(): void {
  playing = false;
  cancelAnimationFrame(frame);
  if (document.getElementById('play')) {
    element('play').innerHTML = playIcon;
    element('play').setAttribute('aria-label', copy(locale).play);
  }
}
function updateProgress(): void {
  element<HTMLInputElement>('scrub').value = String(Math.round(progress * 1_000));
  element('recorded-time').textContent = `${panels.ms(progress * maxDuration())} / ${panels.ms(maxDuration())}`;
  element('slow-ratio').textContent = `×${Math.round(playbackDuration() / maxDuration()).toLocaleString(locale === 'ar' ? 'ar' : 'en-US')}`;
  scene?.setProgress(progress);
  document.querySelectorAll<HTMLElement>('.event-row').forEach((row) => {
    const index = Number(row.dataset.eventIndex);
    const event = activeRun()?.events[index];
    row.classList.toggle('event-future', Boolean(event && event.t > progress * maxDuration()));
  });
}
function tick(time: number): void {
  if (!playing) return;
  if (previousFrame) progress = Math.min(1, progress + (time - previousFrame) / playbackDuration());
  previousFrame = time;
  updateProgress();
  if (progress >= 1) pause();
  else frame = requestAnimationFrame(tick);
}
function play(): void {
  if (playing) { pause(); return; }
  if (progress >= 1) progress = 0;
  playing = true;
  previousFrame = 0;
  element('play').innerHTML = pauseIcon;
  element('play').setAttribute('aria-label', copy(locale).pause);
  frame = requestAnimationFrame(tick);
}
function selectEvent(run: Run, index: number, check?: string): void {
  pause();
  visualSelection = true; focusedCheck = check;
  selection.protocol = run.protocol;
  eventIndex = index;
  progress = Math.max(0, Math.min(1, (run.events[index]?.t ?? 0) / maxDuration()));
  renderInspection();
  element('lane-labels').innerHTML = panels.lanes(activeRuns(), run, copy(locale));
  bindLaneButtons();
  updateProgress();
}
function renderInspection(): void {
  const c = copy(locale);
  const run = activeRun();
  const event = run?.events[eventIndex];
  element('inspector-selection').innerHTML = panels.inspector(run, c);
  const assertion = run?.checks.find((check) => check.id === focusedCheck);
  const pointer=focusedCheck?.startsWith('field:')?focusedCheck.slice(6):undefined;
  const value=pointer&&event?fieldValue(event.payload,pointer):undefined;
  element('payload').textContent = pointer ? panels.json({pointer,value}) : assertion ? panels.json(assertion) : event ? panels.json(event.payload) : c.selectEvent;
  element('event-time').textContent = event ? panels.ms(event.t) : '—';
  element('event-count').textContent = run ? `${run.events.length} ${c.events}` : '';
  if (data) element('inspection-story').innerHTML = inspection(data, run, eventIndex, locale === 'ar');
  if (assertion && !(assertion.status !== 'pass' && element('inspection-story').querySelector('.finding'))) element('inspection-story').insertAdjacentHTML('beforeend', panels.selectedAssertion(assertion, c));
  if (pointer) element('inspection-story').insertAdjacentHTML('beforeend', `<section class="selected-assertion"><strong>${locale==='ar'?'حقل مسجّل':'Recorded field'}</strong><code dir="ltr">${panels.escape(pointer)}</code><pre dir="auto">${panels.escape(panels.json(value))}</pre></section>`);
  element('inspection-story').querySelectorAll<HTMLButtonElement>('[data-inspect-layer]').forEach((button) => {
    button.addEventListener('click', () => { if (run) selectEvent(run, Number(button.dataset.inspectLayer)); });
  });
  element('event-list').innerHTML = panels.eventList(run, eventIndex, c);
  element('checks').innerHTML = panels.checks(run, c);
  // Protocol names are display labels; recorded strings only enter textContent or an escaped panel.
  element('contract-context').textContent = run ? `${run.protocol} / ${run.path} / ${run.mode}` : '';
  if (data) element('comparison').innerHTML = panels.comparison(data, run, c);
  element('event-list').querySelectorAll<HTMLButtonElement>('[data-event-index]').forEach((button) => {
    button.addEventListener('click', () => { if (run) selectEvent(run, Number(button.dataset.eventIndex)); });
  });
  if (run && visualSelection) scene?.select(run.id, eventIndex, focusedCheck);
  else scene?.clearSelection();
  scene?.isolate(isolated ? run?.id : undefined);
}
function bindLaneButtons(): void {
  element('lane-labels').querySelectorAll<HTMLButtonElement>('[data-protocol]').forEach((button) => {
    button.addEventListener('click', () => {
      const run = activeRuns().find((item) => item.protocol === button.dataset.protocol);
      if (run) selectEvent(run, Math.max(0, run.events.findIndex((event) => event.type === 'sdk.event')));
    });
  });
}
function bindTableEvents(): void {
  element('table-view').querySelectorAll<HTMLButtonElement>('[data-event]').forEach((button) => {
    button.addEventListener('click', () => {
      const run = activeRuns().find((item) => item.id === button.dataset.run);
      if (run) selectEvent(run, Number(button.dataset.event));
    });
  });
}
async function ensureScene(): Promise<void> {
  if (scene || sceneLoading || sceneUnavailable || view !== '3d') return;
  sceneLoading = true;
  element('scene-loading').hidden = false;
  const host = element('scene');
  try {
    const { createObservatory } = await import('./scene.ts');
    if (!host.isConnected) return;
    scene = createObservatory(host, selectEvent, reducedMotion.matches, clearNetworkSelection);
    host.querySelector('canvas')?.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      sceneUnavailable = true; view = '2d';
      scene?.dispose(); scene = undefined;
      message(copy(locale).webglFallback); setView();
    }, {once:true});
    scene.setRuns(activeRuns());
    scene.setProgress(progress);
    const run = activeRun();
    if (run && visualSelection) scene.select(run.id, eventIndex, focusedCheck);
    scene.setAmbient(ambientEnabled);
  } catch {
    sceneUnavailable = true;
    view = '2d';
    message(copy(locale).webglFallback);
    setView();
  } finally {
    sceneLoading = false;
    const loading = document.getElementById('scene-loading');
    if (loading) loading.hidden = true;
  }
}
function setView(): void {
  element('scene').hidden = view !== '3d';
  element('table-view').hidden = view !== '2d';
  element('view-3d').setAttribute('aria-pressed', String(view === '3d'));
  element('view-2d').setAttribute('aria-pressed', String(view === '2d'));
  element<HTMLButtonElement>('view-3d').disabled = sceneUnavailable || denseRecording;
  document.querySelectorAll<HTMLElement>('.stage-coordinate').forEach((node) => { node.hidden = view !== '3d'; });
  if (view === '3d') void ensureScene();
  else element('scene-loading').hidden = true;
}
function renderInvestigation(): void {
  if (!data) return;
  pause();
  progress = 1;
  const c = copy(locale);
  const runs = activeRuns();
  visualSelection = false; focusedCheck = undefined; isolated = false;
  element('isolate').setAttribute('aria-pressed','false');
  denseRecording = runs.length > 8 || runs.reduce((sum, row) => sum + row.events.length, 0) > 800;
  if (denseRecording) { view = '2d'; message(locale === 'ar' ? 'تسجيل كثيف: الجدول الكامل متاح لحماية موارد الرسم.' : 'Dense recording: the complete 2D table is used to bound rendering resources.'); }
  let run = activeRun();
  if (!run && runs[0]) { selection.protocol = runs[0].protocol; run = runs[0]; }
  eventIndex = Math.max(0, run?.events.findIndex((event) => event.type === 'sdk.event') ?? 0);
  element('lane-labels').innerHTML = panels.lanes(runs, run, c);
  element('table-view').innerHTML = runs.length ? panels.table(runs, c) : `<p class="empty-state">${c.noRun}</p>`;
  element('run-strip').innerHTML = `<span class="scope-dot"></span><span>${c.recorded}</span><span class="mono">${runs.reduce((sum, row) => sum + row.events.length, 0)} ${c.events}</span><span class="mono">${data.source.commit.slice(0, 7)}</span>`;
  element('observatory')?.classList.toggle('mutated', selection.variant !== 'baseline');
  bindLaneButtons(); bindTableEvents(); renderInspection();
  scene?.setRuns(denseRecording ? [] : runs);
  setView(); updateProgress();
}
function renderMatrix(): void {
  if (!data) return;
  const profile = evidenceProfile(data, selection.scenario);
  element('matrix-summary').innerHTML = panels.matrixSummary(profile, copy(locale));
  element('matrix-table').innerHTML = panels.matrix(profile, matrixFilter, copy(locale));
  element('matrix-table').querySelectorAll<HTMLButtonElement>('[data-open-run]').forEach((button) => {
    button.addEventListener('click', () => {
      const run = data?.runs.find((row) => row.id === button.dataset.openRun);
      if (!run) return;
      selection = { scenario: run.scenario, path: run.path, mode: run.mode, variant: run.variant, protocol: run.protocol };
      syncControls(); renderInvestigation(); setSpace('observatory'); element('workspace').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    });
  });
}
function syncControls(): void {
  ['scenario', 'path', 'mode', 'variant'].forEach((key) => {
    element<HTMLSelectElement>(key).value = selection[key as keyof Selection];
  });
}
function showEvidence(): void {
  if (!data) return;
  element('loading').hidden = true;
  element('loaded').hidden = data.runs.length === 0;
  if (!data.runs.length) {
    element('loading').hidden = false;
    element('loading').innerHTML = `<p>${copy(locale).empty}</p><button id="empty-restore" class="primary-button">${copy(locale).reset}</button>`;
    element('empty-restore').addEventListener('click', () => void load());
    return;
  }
  const c = copy(locale);
  element('provenance-label').textContent = imported ? c.imported : c.recorded;
  if (!data.runs.some(run => run.scenario === selection.scenario)) {
    selection = { ...selection, ...Object.fromEntries(['scenario','path','mode','variant','protocol'].map(key => [key, data!.runs[0][key as keyof Run]])) } as Selection;
  }
  element('provenance-label').classList.toggle('unverified', imported);
  element('restore').hidden = !imported;
  element('security').innerHTML = panels.security(data, c);
  element('provenance').innerHTML = panels.provenance(data, c);
  element('limitations').innerHTML = panels.limitations(data, c);
  if (imported) message(c.importedNotice);
  syncControls(); renderInvestigation(); renderMatrix();
}
async function load(): Promise<void> {
  pause();
  element('loading').hidden = false;
  element('loaded').hidden = true;
  element('loading').textContent = copy(locale).loading;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}evidence.json`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) throw new Error('Evidence exceeds 5 MB');
    data = validateEvidence(JSON.parse(text));
    imported = false;
    message('');
    showEvidence();
  } catch (failure) {
    element('loading').innerHTML = `<p>${copy(locale).loadError}</p><button id="retry" class="primary-button">${copy(locale).retry}</button>`;
    message(failure instanceof Error ? failure.message : 'Load failed', true);
    element('retry').addEventListener('click', () => void load());
  }
}
function download(complete = false): void {
  if (!data) return;
  const artifact = complete ? data : evidenceProfile(data, selection.scenario);
  const blob = new Blob([JSON.stringify(artifact, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = `axis-${imported ? 'unverified' : 'recorded'}-${complete ? 'complete' : isEnglishScenario(selection.scenario) ? 'english' : 'multilingual'}-evidence.json`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
async function importFile(file: File | undefined): Promise<void> {
  if (!file) return;
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('Maximum file size is 5 MB');
    const candidate = validateEvidence(JSON.parse(await file.text()));
    pause(); data = candidate; imported = true; showEvidence();
  } catch (failure) {
    message(`${copy(locale).importError} ${failure instanceof Error ? failure.message : ''}`, true);
  } finally {
    element<HTMLInputElement>('file-input').value = '';
  }
}
function mount(): void {
  pause(); scene?.dispose(); scene = undefined; sceneLoading = false;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.querySelector('.skip-link')!.textContent = locale === 'ar' ? 'تخطي إلى الفحص' : 'Skip to investigation';
  root.innerHTML = layout(copy(locale), locale);
  document.querySelectorAll<HTMLButtonElement>('[data-space]').forEach((button) => {
    button.addEventListener('click', () => setSpace(button.dataset.space!));
  });
  document.querySelectorAll<HTMLAnchorElement>('.top-nav a').forEach((link) => {
    link.addEventListener('click', () => setSpace(['#matrix','#scope'].includes(link.hash) ? 'ledger' : 'observatory'));
  });
  element('isolate').setAttribute('aria-pressed', String(isolated));
  element('isolate').addEventListener('click', () => {
    isolated = !isolated; element('isolate').setAttribute('aria-pressed', String(isolated));
    scene?.isolate(isolated ? activeRun()?.id : undefined);
  });
  element('focus-divergence').addEventListener('click', () => {
    const failed = activeRuns().find((run) => run.status !== 'pass');
    if (failed) { selectEvent(failed, Math.max(0, failed.events.length - 1)); scene?.focusDivergence(); }
    else message(locale === 'ar' ? 'لا يوجد تحقق فاشل في هذا الاختيار.' : 'No failed check in this selection. Try the cached-token experiment.');
  });
  element('clear-selection').addEventListener('click', clearNetworkSelection);
  element<HTMLButtonElement>('ambient-toggle').disabled = reducedMotion.matches;
  element('ambient-toggle').setAttribute('aria-pressed',String(ambientEnabled));
  element('ambient-toggle').textContent = locale === 'ar' ? (ambientEnabled ? 'إيقاف الحركة المحيطية' : 'تشغيل الحركة المحيطية') : (ambientEnabled ? 'Pause ambient motion' : 'Resume ambient motion');
  element('ambient-toggle').addEventListener('click', () => {
    ambientEnabled = !ambientEnabled; scene?.setAmbient(ambientEnabled);
    element('ambient-toggle').setAttribute('aria-pressed',String(ambientEnabled));
    element('ambient-toggle').textContent = locale === 'ar' ? (ambientEnabled ? 'إيقاف الحركة المحيطية' : 'تشغيل الحركة المحيطية') : (ambientEnabled ? 'Pause ambient motion' : 'Resume ambient motion');
  });
  element('cache-experiment').addEventListener('click', () => {
    selection = { scenario: isEnglishScenario(selection.scenario) ? 'english-text-and-tools' : 'counted-text-and-tools', path: selection.path, mode: selection.mode,
      variant: 'anthropic-cache-accounting', protocol: 'anthropic' };
    syncControls(); renderInvestigation(); element('focus-divergence').click();
  });
  ['scenario', 'path', 'mode', 'variant'].forEach((key) => {
    element<HTMLSelectElement>(key).addEventListener('change', (event) => {
      selection = { ...selection, [key]: (event.target as HTMLSelectElement).value };
      renderInvestigation(); renderMatrix();
    });
  });
  element('play').addEventListener('click', play);
  element('restart').addEventListener('click', () => { pause(); progress = 0; updateProgress(); });
  element<HTMLInputElement>('scrub').addEventListener('input', (event) => {
    pause(); progress = Number((event.target as HTMLInputElement).value) / 1_000; updateProgress();
  });
  element('view-3d').addEventListener('click', () => { view = '3d'; setView(); });
  element('view-2d').addEventListener('click', () => { view = '2d'; setView(); });
  element('locale-toggle').addEventListener('click', () => { locale = locale === 'en' ? 'ar' : 'en'; mount(); element('locale-toggle').focus(); });
  element('matrix-filter').addEventListener('change', (event) => {
    matrixFilter = (event.target as HTMLSelectElement).value; renderMatrix();
  });
  element<HTMLSelectElement>('matrix-filter').value = matrixFilter;
  element('export').addEventListener('click', () => download());
  element('export-all').addEventListener('click', () => download(true));
  element('report-open').addEventListener('click', () => {const run=activeRun();if(data&&run)showIntegrityReport(data,run,imported,locale==='ar');});
  element('import').addEventListener('click', () => element<HTMLInputElement>('file-input').click());
  element<HTMLInputElement>('file-input').addEventListener('change', (event) => {
    void importFile((event.target as HTMLInputElement).files?.[0]);
  });
  element('restore').addEventListener('click', () => void load());
  const guide = element<HTMLDialogElement>('guide');
  element('guide-open').addEventListener('click', () => guide.showModal());
  ['guide-close', 'guide-done'].forEach((id) => element(id).addEventListener('click', () => guide.close()));
  guide.addEventListener('click', (event) => { if (event.target === guide) guide.close(); });
  if (data) showEvidence();
  setSpace(space);
}
function setSpace(value: string): void {
  space = value;
  document.querySelectorAll<HTMLElement>('[data-pane]').forEach((node) => { node.hidden = node.dataset.pane !== value; });
  document.querySelectorAll<HTMLButtonElement>('[data-space]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.space === value));
  });
  const controls = document.querySelector<HTMLElement>('.selection-strip');
  if (controls) controls.hidden = !['observatory', 'regression'].includes(value);
  document.body.dataset.space = value;
  if (value !== 'observatory') pause();
}
function opening(): void {
  revelation(root, reducedMotion.matches, () => element('guide-open').focus());
}
function clearNetworkSelection(): void {
  visualSelection = false; focusedCheck = undefined; isolated = false; progress = 1;
  element('isolate').setAttribute('aria-pressed','false'); scene?.clearSelection(); renderInspection(); updateProgress();
}

document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
reducedMotion.addEventListener('change', () => {
  pause(); if (reducedMotion.matches) { ambientEnabled=false;scene?.setAmbient(false);view='2d';setView(); }
  const button=element<HTMLButtonElement>('ambient-toggle');button.disabled=reducedMotion.matches;
  button.setAttribute('aria-pressed',String(ambientEnabled));
  button.textContent=locale==='ar'?(ambientEnabled?'إيقاف الحركة المحيطية':'تشغيل الحركة المحيطية'):(ambientEnabled?'Pause ambient motion':'Resume ambient motion');
});
window.addEventListener('pagehide', () => { pause(); scene?.dispose(); });
mount(); opening(); void load();
