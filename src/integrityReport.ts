// A local, printable selected-run report. Printing/Save as PDF is supplied by the browser, not a remote service.
import {escape,json} from './panels.ts';
import type {Evidence,Run} from './types.ts';
export function showIntegrityReport(data:Evidence,run:Run,imported:boolean,ar:boolean):void {
  document.getElementById('axis-integrity-report')?.remove();
  const dialog=document.createElement('dialog');dialog.id='axis-integrity-report';dialog.className='integrity-report';dialog.dir=ar?'rtl':'ltr';
  const t=(en:string,arabic:string)=>ar?arabic:en;
  dialog.setAttribute('aria-label',t('Selected integrity report','تقرير النزاهة للاختيار الحالي'));
  dialog.innerHTML=`<div class="report-actions"><button data-print-report class="primary-button">${t('Print / Save as PDF','طباعة / حفظ PDF')}</button><button data-close-report class="secondary-button">${t('Close','إغلاق')}</button></div>
    <header class="report-heading"><span>AXIS — AI &amp; Protocol Integrity</span><h1>${t('Selected integrity report','تقرير النزاهة للاختيار الحالي')}</h1><p>Different paths. One truth.</p></header>
    <p class="report-scope">${imported?t('IMPORTED · UNVERIFIED PROVENANCE','مستورد · مصدر غير موثّق'):t('RECORDED · SCRIPTED PROVIDER','تسجيل سابق · مزود مبرمج للاختبار')}. ${t('This is recorded evidence, not live execution. Controlled mutations are not current production defects.','هذه أدلة مسجّلة وليست تنفيذًا حيًا. الطفرات المضبوطة ليست عيوبًا حالية في الإنتاج.')}</p>
    <dl class="report-context"><div><dt>${t('Scenario / path / mode','السيناريو / المسار / النمط')}</dt><dd dir="ltr">${escape(`${run.scenario} / ${run.path} / ${run.mode}`)}</dd></div>
    <div><dt>${t('Protocol / variant','البروتوكول / النسخة')}</dt><dd dir="ltr">${escape(`${run.protocol} / ${run.variant}`)}</dd></div>
    <div><dt>${t('Source commit','التزام المصدر')}</dt><dd dir="ltr">${escape(data.source.commit)}</dd></div>
    <div><dt>${t('Artifact generated','تاريخ التسجيل')}</dt><dd dir="ltr">${escape(data.generatedAt)}</dd></div></dl>
    <h2>${t('Independent expectations','التوقعات المستقلة')}</h2>
    ${run.checks.map(check=>`<article class="report-check"><h3>${escape(check.id)} · ${escape(check.status)}</h3><p>${escape(check.detail)}</p>
      <div class="report-values"><div><strong>${t('Expected','المتوقع')}</strong><pre dir="auto">${escape(json(check.expected))}</pre></div><div><strong>${t('Observed','الملاحظ')}</strong><pre dir="auto">${escape(json(check.actual))}</pre></div></div></article>`).join('')}
    <h2>${t('Recorded security verification','تحقق أمني مسجّل')}</h2><p>${t('Separate composed tests; existing controls, synthetic providers and a real local MCP server. Counts below come from the artifact, not this browser session.','اختبارات مركّبة منفصلة لضوابط موجودة، مع مزود مبرمج وخادم MCP محلي فعلي. الأعداد أدناه من التسجيل وليست من جلسة المتصفح.')}</p>
    <table><thead><tr><th>${t('Case','الحالة')}</th><th>Provider</th><th>MCP tools/call</th><th>Handler</th></tr></thead><tbody>${(data.security?.observations??[]).map(row=>`<tr><td>${escape(row.id)}</td><td>${row.providerRequests}</td><td>${row.mcpCalls.length}</td><td>${row.executedArguments.length}</td></tr>`).join('')}</tbody></table>
    <h2>${t('Source and boundaries','المصدر والحدود')}</h2><p><a href="https://github.com/tensorpass/aiconnect/tree/${data.source.commit}" target="_blank" rel="noopener">${t('Pinned source','المصدر المثبّت')} ↗</a>${run.protocol==='anthropic'?' · <a href="cached-usage-test.txt" target="_blank" rel="noopener">'+t('Local accounting regression test','اختبار حساب الرموز المحلي')+'</a>':''}</p>
    <ul>${data.scope.limitations.map(item=>`<li>${escape(item)}</li>`).join('')}</ul><p>${t('Arabic fixture text is intentional where present; interface language does not translate or alter raw evidence. The primary JSON export contains the selected language profile. The separate full archive retains all multilingual recordings. This report covers the selected run.','النص العربي مقصود في الاختبار؛ لغة الواجهة لا تترجم الدليل الخام أو تغيّره. تصدير JSON يحتوي التسجيل الكامل، وهذا التقرير يغطي التشغيل المختار.')}</p>`;
  dialog.querySelector('[data-close-report]')!.addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-print-report]')!.addEventListener('click',()=>window.print());
  dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
}
