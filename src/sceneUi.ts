// Controls and labels anchored to actual lane/event coordinates. Trace values never become markup.
import { Vector3 } from 'three';
import type { Camera } from 'three';
import { PROTOCOL_NAMES } from './types.ts';
import type { Run } from './types.ts';
import { nexusGraph, recordedFields } from './nexusModel.ts';

export function createSceneUi(
  host: HTMLElement, onSelect: (run: Run, index: number, check?: string) => void, cameraAction: (action: string) => void,
) {
  const arabic = document.documentElement.lang === 'ar';
  const layer = document.createElement('div'); layer.className = 'scene-label-layer';
  const toolbar = document.createElement('div'); toolbar.className = 'scene-toolbar';
  toolbar.setAttribute('role', 'group'); toolbar.setAttribute('aria-label', arabic ? 'أدوات الكاميرا' : 'Camera controls');
  const controls = [
    ['left', '↶', 'Rotate left', 'تدوير لليسار'], ['right', '↷', 'Rotate right', 'تدوير لليمين'],
    ['top', '⌗', 'Top view', 'منظور علوي'], ['zoom-in', '+', 'Zoom in', 'تكبير'],
    ['zoom-out', '−', 'Zoom out', 'تصغير'], ['reset', '⟲', 'Reset camera', 'إعادة الكاميرا'],
  ];
  controls.forEach(([action, symbol, en, ar]) => {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.camera = action;
    button.textContent = symbol; button.setAttribute('aria-label', arabic ? ar : en); button.title = arabic ? ar : en;
    button.addEventListener('click', () => cameraAction(action)); toolbar.append(button);
  });
  const picker = document.createElement('select'); picker.id = 'scene-event-pick';
  picker.setAttribute('aria-label', arabic ? 'اختر حدثًا مسجّلًا في المشهد' : 'Select a recorded scene event');
  const legend = document.createElement('p'); legend.className = 'scene-event-legend';
  legend.textContent = arabic ? 'نقاط: أحداث/حقول/توقعات · وصلات: ترتيب/احتواء/فئة/مقارنة · السماوي ← النحاس: مدخل ← نتيجة · △ تحقق فاشل · خطوط خافتة: دليل مكاني. الحركة المحيطية توضيحية وليست مرورًا حيًا.'
    : 'Vertices: events, fields, checks · Links: order / contains / category / comparison · Cyan → copper: input → result · △ failed check · Faint mesh: spatial guides. Ambient signals are illustrative, not live traffic.';
  const pickerWrap = document.createElement('div'); pickerWrap.className = 'scene-event-picker';
  pickerWrap.append(picker); host.append(layer, legend, toolbar, pickerWrap);
  let entries: { run: Run; index: number; check?: string }[] = []; let labels: { node: HTMLElement; position: Vector3; runId: string }[] = [];
  let isolated: string | undefined;
  let captionRun = '';
  picker.addEventListener('change', () => {
    const entry = entries[picker.selectedIndex]; if (entry) onSelect(entry.run, entry.index, entry.check);
  });
  return {
    setRuns(runs: Run[], _duration: number) {
      const graph = nexusGraph(runs);
      layer.replaceChildren(); picker.replaceChildren(); labels = []; entries = [];
      captionRun = '';
      runs.forEach((run, lane) => {
        const points = graph.nodes.filter((node) => node.run.id === run.id);
        const name = document.createElement('span'); name.className = 'scene-lane-caption';
        name.textContent = `${String(lane + 1).padStart(2, '0')} / ${run.protocol.toUpperCase()}`;
        const first = points[0];
        layer.append(name); labels.push({ node: name, position: new Vector3(first?.x ?? -6, first?.y ?? 0, first?.z ?? 0), runId: run.id });
        run.events.forEach((event, index) => {
          const option = document.createElement('option'); option.value = `${run.id}|${index}`;
          option.textContent = `${PROTOCOL_NAMES[run.protocol]} / ${event.type} / ${event.t.toFixed(3)} ms`;
          entries.push({ run, index }); picker.append(option);
          recordedFields(event.payload).forEach((field) => {
            const option = document.createElement('option');option.value=`${run.id}|field|${index}|${field.pointer}`;
            option.textContent=`${PROTOCOL_NAMES[run.protocol]} / FIELD ${field.pointer} / ${event.t.toFixed(3)} ms`;
            entries.push({run,index,check:'field:'+field.pointer});picker.append(option);
          });
        });
        run.checks.forEach((check) => {
          const option = document.createElement('option'); option.value = `${run.id}|check|${check.id}`;
          option.textContent = `${PROTOCOL_NAMES[run.protocol]} / CHECK ${check.id} / ${check.status}`;
          entries.push({run,index:Math.max(0,run.events.length-1),check:check.id});picker.append(option);
        });
        const failed = run.checks.filter((check) => check.status !== 'pass').map((check) => check.id);
        if (run.status !== 'pass') {
          const marker = document.createElement('button'); marker.type = 'button';
          marker.className = 'scene-failure'; marker.dataset.sceneFailure = run.id;
          marker.textContent = `△ ${failed.join(', ') || run.status}`;
          marker.title = arabic ? 'فشل تحقق فعلي في هذا التشغيل المسجّل' : 'Actual failed checks in this recorded run';
          marker.addEventListener('click', () => onSelect(run, Math.max(0, run.events.length - 1)));
          const terminal = points.find((point) => point.failed && point.kind === 'expectation') ?? points.at(-1);
          layer.append(marker); labels.push({ node: marker,
            position: new Vector3(terminal?.x ?? 6, (terminal?.y ?? 1) + 0.5, terminal?.z ?? 0), runId: run.id });
        }
      });
    },
    project(camera: Camera) {
      labels.forEach(({ node, position, runId }) => {
        const point = position.clone().project(camera);
        const failure=node.classList.contains('scene-failure');
        const left=(point.x+1)*50,top=(1-point.y)*50;
        node.style.left = `${failure?Math.max(12,Math.min(88,left)):left}%`;node.style.top = `${failure?Math.max(14,Math.min(78,top)):top}%`;
        node.hidden = Boolean(isolated && isolated !== runId) || (node.classList.contains('scene-lane-caption')&&captionRun!==runId)
          || (!failure&&(Math.abs(point.x)>1.12||Math.abs(point.y)>1.12));
      });
    },
    isolate(id: string | undefined) { isolated = id; },
    focus(id: string) { captionRun = id; },
    select(id: string, index: number, check?: string) {
      captionRun = id;
      const option = entries.findIndex((entry) => entry.run.id === id && entry.index === index && entry.check === check);
      if (option >= 0) picker.selectedIndex = option;
    },
    dispose() { layer.remove(); toolbar.remove(); legend.remove(); pickerWrap.remove(); entries = []; labels = []; },
  };
}
