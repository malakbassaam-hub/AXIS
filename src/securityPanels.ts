// Interactive boundary cases show observed counts from the real composed tests, without inventing an event timeline.
import type { Copy } from './locale.ts';
import type { Evidence, SecurityObservation } from './types.ts';

const escaped = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,
  (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
const json = (value: unknown) => escaped(JSON.stringify(value ?? null, null, 2));

function boundaryCase(observation: SecurityObservation, copy: Copy, index: number): string {
  const title = observation.id === 'deny-trust' ? copy.securityDenied
    : observation.id === 'approve-ask' ? copy.securityApproved : copy.securityStopped;
  const permitted = observation.mcpCalls.length > 0;
  const gate = observation.id === 'deny-trust' ? copy.policyHeld
    : observation.id === 'approve-ask' ? copy.consentGranted : copy.stopHeld;
  const counts = [[copy.providerRequests, observation.providerRequests],
    [copy.outboundCalls, observation.mcpCalls.length], [copy.handlerRuns, observation.executedArguments.length]];
  return `<details class="boundary-case" data-security-case="${observation.id}" ${index === 0 ? 'open' : ''}>
    <summary><span class="boundary-number">S.0${index + 1}</span><strong>${title}</strong><span>⌄</span></summary>
    <div class="boundary-flow" aria-label="${copy.observedCounts}">
      <div><span>01</span><strong>${copy.boundaryProvider}</strong><small>${observation.providerRequests} ${copy.providerRequests}</small></div>
      <b aria-hidden="true">→</b><div class="${permitted ? 'boundary-allow' : 'boundary-held'}"><span>02</span><strong>${copy.boundaryGate}</strong><small>${gate}</small></div>
      <b aria-hidden="true">${permitted ? '→' : '⊣'}</b><div class="${permitted ? '' : 'boundary-inactive'}"><span>03</span><strong>${copy.boundaryMcp}</strong><small>${observation.mcpCalls.length} tools/call</small></div>
      <b aria-hidden="true">${permitted ? '→' : '⊣'}</b><div class="${permitted ? '' : 'boundary-inactive'}"><span>04</span><strong>${copy.boundaryServer}</strong><small>${observation.executedArguments.length} ${copy.handlerRuns}</small></div>
      <b aria-hidden="true">→</b><div><span>05</span><strong>${copy.continuation}</strong><small>${permitted ? copy.consentGranted : gate}</small></div>
    </div><div class="boundary-counts">${counts.map(([label, value]) =>
      `<div><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>
    <details class="boundary-data"><summary>${copy.inspectObservation}</summary>
      <pre dir="ltr">${json({ providerRequests: observation.providerRequests, mcpMethods: observation.mcpMethods,
        mcpCalls: observation.mcpCalls, executedArguments: observation.executedArguments })}</pre>
      <h4>${copy.continuation}</h4><pre dir="ltr">${json(observation.continuationResult)}</pre></details>
  </details>`;
}

export function securityObservations(data: Evidence, copy: Copy): string {
  const rows = data.security?.observations;
  if (!rows?.length) return '';
  return `<div class="boundary-evidence"><p class="boundary-intro">${copy.observationHelp}</p>
    ${rows.map((row, index) => boundaryCase(row, copy, index)).join('')}
    <p class="boundary-method">${copy.observationMethod}</p></div>`;
}
