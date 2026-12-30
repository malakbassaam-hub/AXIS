// Static interface structure; evidence-derived text is escaped by the panel renderers.
import type { Copy, Locale } from './locale.ts';

export const mark = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 46 32 12l19 34M20 35h24M12 51l40-38M12 13l40 38"/><circle cx="32" cy="32" r="5"/><circle cx="32" cy="32" r="11"/></svg>`;
export const playIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 9 6-9 6Z"/></svg>';
export const pauseIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h3v12H6zm5 0h3v12h-3z"/></svg>';

export function layout(c: Copy, locale: Locale): string {
  return `
    <header class="masthead">
      <a class="brand" href="#workspace" aria-label="AXIS — ${c.subtitle}">${mark}<span>AXIS<small>${c.subtitle}</small></span></a>
      <nav class="top-nav" aria-label="${locale === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}">
        <a href="#workspace">${c.bench}</a><a href="#matrix">${c.evidence}</a><a href="#scope">${c.scope}</a>
      </nav>
      <div class="header-actions"><button class="text-button" id="guide-open">? <span>${c.openGuide}</span></button>
      <button class="locale-button" id="locale-toggle" lang="en">${locale === 'en' ? 'Arabic' : 'English'}</button></div>
    </header>
    <main id="workspace">
      <section class="hero" aria-labelledby="hero-title">
        <div><div class="eyebrow"><span class="square"></span><span id="provenance-label">${c.recorded}</span></div>
        <h1 id="hero-title">${locale === 'ar' ? 'شبكة البروتوكولات' : 'Protocol <em>Nexus.</em>'}</h1><p class="hero-intro">${c.intro}</p></div>
        <div class="hero-signature"><span class="signature-axis">⨯</span><p>${c.tagline}</p><small>${c.readOnly}</small></div>
      </section>
      <div id="message" class="message" role="status" aria-live="polite" hidden></div>
      <section id="loading" class="loading-panel" role="status"><span class="loading-orbit"></span><p>${c.loading}</p></section>
      <div id="loaded" hidden>
        <nav class="experience-nav" aria-label="${locale === 'ar' ? 'مساحات التحقيق' : 'Investigation spaces'}">
          <button data-space="observatory" aria-pressed="true">01 <span>${locale === 'ar' ? 'المرصد' : 'Observatory'}</span></button>
          <button data-space="regression" aria-pressed="false">02 <span>${locale === 'ar' ? 'مختبر الانحدار' : 'Regression lab'}</span></button>
          <button data-space="security" aria-pressed="false">03 <span>${locale === 'ar' ? 'بنية الثقة' : 'Trust architecture'}</span></button>
          <button data-space="ledger" aria-pressed="false">04 <span>${locale === 'ar' ? 'سجل الأدلة' : 'Evidence ledger'}</span></button>
        </nav>
        <section class="selection-strip" aria-label="${c.bench}">
          <label><span>01 / ${c.scenario}</span><select id="scenario"><optgroup label="${c.englishProfile}"><option value="english-text-and-tools">${c.counted}</option><option value="english-missing-usage">${c.missing}</option></optgroup><optgroup label="${c.multilingualProfile}"><option value="counted-text-and-tools">${c.unicodeCounted}</option><option value="missing-usage">${c.unicodeMissing}</option></optgroup></select></label>
          <label><span>02 / ${c.path}</span><select id="path"><option value="wallet">${c.wallet}</option><option value="web-account">${c.web}</option></select></label>
          <label><span>03 / ${c.mode}</span><select id="mode"><option value="stream">${c.stream}</option><option value="whole">${c.whole}</option></select></label>
          <label class="variant-select"><span>04 / ${c.variant}</span><select id="variant"><option value="baseline">${c.baseline}</option><option value="anthropic-missing-usage">${c.mutationA}</option><option value="responses-usage-details">${c.mutationB}</option><option value="anthropic-cache-accounting">${c.mutationC}</option></select></label>
        </section>
        <div class="investigation-grid" data-pane="observatory">
          <section id="observatory" class="observatory panel" aria-labelledby="stage-title">
            <div class="section-top"><div><span class="section-index">I /</span><h2 id="stage-title">${c.optical}</h2></div>
              <div class="segmented" role="group" aria-label="${c.optical}"><button id="view-3d" aria-pressed="true">${c.view3d}</button><button id="view-2d" aria-pressed="false">${c.view2d}</button></div>
            </div>
            <p class="stage-help">${locale === 'ar' ? 'اختر نقطة لإضاءة مسارها وفحص الدليل. الحركة المحيطية مستقلة عن إعادة التشغيل المسجّلة.' : 'Select a vertex to illuminate its evidence path. Ambient motion is separate from recorded replay.'}</p><div class="stage-body"><div id="scene" class="scene"></div><div id="table-view" class="table-view" hidden></div>
              <div id="scene-loading" class="scene-loading">${c.loading}</div>
              <div class="stage-coordinate coordinate-start" aria-hidden="true">t₀ <span>INPUT</span></div>
              <div class="stage-coordinate coordinate-end" aria-hidden="true">tₙ <span>OUTPUT</span></div>
            </div>
            <div id="lane-labels" class="lane-labels"></div>
            <div class="investigation-actions"><button id="isolate" aria-pressed="false">${locale === 'ar' ? 'إبراز البروتوكول' : 'Focus protocol'}</button><button id="clear-selection">${locale === 'ar' ? 'مسح الاختيار' : 'Clear selection'}</button><button id="ambient-toggle" aria-pressed="true">${locale === 'ar' ? 'إيقاف الحركة المحيطية' : 'Pause ambient motion'}</button><button id="focus-divergence">${locale === 'ar' ? 'تركيز الاختلاف' : 'Focus divergence'} ↗</button><button id="cache-experiment">${locale === 'ar' ? 'تجربة التخزين المؤقت' : 'Cached-token experiment'} →</button></div>
            
            <div class="transport"><button id="play" class="play-button" aria-label="${c.play}">${playIcon}</button><button id="restart" class="icon-button" aria-label="${c.restart}">↺</button>
              <div class="timeline"><label class="sr-only" for="scrub">${c.scrub}</label><input id="scrub" type="range" min="0" max="1000" value="1000" step="1"/><div class="timeline-labels"><span>${c.slow} <b id="slow-ratio"></b></span><span id="recorded-time" dir="ltr"></span></div></div>
            </div>
            <div class="run-strip" id="run-strip"></div>
          </section>
          <aside class="inspector panel" aria-labelledby="inspector-title">
            <div class="section-top"><div><span class="section-index">II /</span><h2 id="inspector-title">${c.inspector}</h2></div><span class="small-cross" aria-hidden="true">＋</span></div>
            <div id="inspector-selection"></div><div id="inspection-story"></div>
            <details class="raw-disclosure"><summary>${c.fullPayload} <span id="event-time" dir="ltr"></span></summary>
            <pre id="payload" class="payload" dir="ltr" tabindex="0"></pre></details>
            <div class="event-list-head"><h3>${c.source}</h3><span id="event-count"></span></div><div id="event-list" class="event-list"></div>
          </aside>
        </div>
        <section class="contract-section" data-pane="regression" aria-labelledby="contract-title"><div class="section-heading"><div><span class="section-index">III /</span><h2 id="contract-title">${c.checks}</h2></div><p id="contract-context"></p></div><div id="checks" class="checks-grid"></div></section>
        <section class="comparison panel" data-pane="regression" aria-labelledby="comparison-title"><div class="section-top"><div><span class="section-index">IV /</span><h2 id="comparison-title">${c.comparison}</h2></div></div><p class="section-explainer">${c.compareHelp}</p><div id="comparison"></div></section>
        <section id="matrix" class="matrix-section" data-pane="ledger" aria-labelledby="matrix-title"><div class="section-heading"><div><span class="section-index">V /</span><h2 id="matrix-title">${c.matrix}</h2></div><label class="matrix-filter"><span class="sr-only">${c.filter}</span><select id="matrix-filter"><option value="baseline">${c.baselineOnly}</option><option value="failures">${c.failuresOnly}</option><option value="all">${c.all}</option></select></label></div><div id="matrix-summary" class="matrix-summary"></div><div id="matrix-table" class="matrix-table"></div></section>
        <section id="evidence" class="evidence-section" data-pane="security" aria-labelledby="security-title"><div class="section-heading"><div><span class="section-index">VI /</span><h2 id="security-title">${locale === 'ar' ? 'بنية الثقة' : 'Trust architecture'}</h2></div><span class="boundary-label">${locale === 'ar' ? 'تحقق من ضوابط موجودة' : 'EXISTING CONTROLS · VERIFIED'}</span></div><p class="section-explainer">${c.securityIntro}</p><div id="security" class="security-grid"></div><p class="scope-note">${c.securityLimit}</p></section>
        <section id="scope" class="scope-grid" data-pane="ledger"><div class="panel provenance-panel"><span class="section-index">VII /</span><h2>${c.provenance}</h2><div id="provenance"></div><div class="artifact-actions"><button id="export" class="primary-button">↓ ${c.export} (JSON)</button><button id="export-all" class="secondary-button">${c.exportAll} (JSON)</button><button id="report-open" class="secondary-button">${c.report}</button><button id="import" class="secondary-button">↑ ${c.import}</button><button id="restore" class="text-button" hidden>${c.reset}</button></div><p class="file-hint">${c.fileHint}</p><input type="file" id="file-input" accept="application/json,.json" hidden/></div><div class="panel limitations-panel"><h2>${c.limitations}</h2><div id="limitations"></div></div></section>
      </div>
    </main>
    <footer><div class="footer-brand">${mark}<span>AXIS</span></div><p>${c.about}</p><span>${c.tagline}</span></footer>
    <dialog id="guide" class="guide-dialog"><button id="guide-close" class="dialog-close" aria-label="${c.close}">×</button><div class="dialog-mark">${mark}</div><span class="eyebrow">AXIS / FIELD GUIDE</span><h2>${c.guideTitle}</h2><ol><li>${c.guide1}</li><li>${c.guide2}</li><li>${c.guide3}</li><li>${c.guide4}</li></ol><button id="guide-done" class="primary-button">${c.close} →</button></dialog>
  `;
}

