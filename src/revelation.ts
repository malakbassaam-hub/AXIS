// Illustrative optical introduction with a shared lazy Three.js module and an immediate SVG alternative.
import { mark } from './layout.ts';
export function revelation(root: HTMLElement, reduced: boolean, onDismiss: () => void): void {
  if (reduced) return;
  const intro = document.createElement('div'); intro.className = 'opening revelation';
  intro.setAttribute('role', 'dialog'); intro.setAttribute('aria-modal', 'true'); intro.setAttribute('aria-label', 'AXIS — The Revelation');
  const paths = Array.from({ length: 11 }, (_, layer) => {
    const points = Array.from({ length: 95 }, (_, i) => {
      const x = i * 14; const y = 235 + (layer - 5) * 19 + Math.sin(i / 13 + layer / 4) * 75;
      return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `<path class="revelation-fiber ${layer === 6 ? 'illustrative-split' : ''}" data-layer="${layer}" d="${points}"/>`;
  }).join('');
  intro.innerHTML = `<button class="opening-skip secondary-button">Skip opening ↗</button>
    <div class="revelation-optics" aria-hidden="true"><svg viewBox="0 0 1320 480"><defs><linearGradient id="signal-spectrum"><stop stop-color="#168DCD"/><stop offset=".55" stop-color="#14B8A6"/><stop offset="1" stop-color="#D9E5EB"/></linearGradient></defs>${paths}</svg></div>
    <div class="revelation-chapter" aria-hidden="true"><span>01 / THE SIGNAL</span><span>02 / THE TRANSFORMATION</span><span>03 / THE DIVERGENCE</span><span>04 / THE REVELATION</span></div>
    <div class="revelation-identity">${mark}<h2>AXIS</h2><p>AI & PROTOCOL INTEGRITY</p><strong>The Integrity Continuum</strong><span>Different paths. One truth.</span></div>
    <p class="revelation-disclaimer">Illustrative optical sequence · Recorded evidence follows</p>`;
  document.body.append(intro); root.inert = true; const skip = document.querySelector<HTMLElement>('.skip-link'); if (skip) skip.inert = true;
  let closed = false;
  let disposeScene: (() => void) | undefined;
  const optical = intro.querySelector<HTMLElement>('.revelation-optics')!;
  void import('./revelationScene.ts').then(({ mountRevelation }) => {
    if (closed) return;
    try { disposeScene = mountRevelation(optical); intro.classList.add('has-optical-scene'); } catch { /* Immediate SVG alternative stays visible. */ }
  });
  const dismiss = () => { if (closed) return; closed = true; clearTimeout(timer); root.inert = false;
    if (skip) skip.inert = false; document.removeEventListener('keydown', escape); disposeScene?.(); intro.remove(); onDismiss(); };
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss(); };
  const timer = setTimeout(dismiss, 7_200); intro.querySelector('button')!.addEventListener('click', dismiss);
  intro.querySelector<HTMLButtonElement>('button')!.focus(); document.addEventListener('keydown', escape);
}
