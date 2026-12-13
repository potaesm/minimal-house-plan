import { createElevation, ELEVATIONS } from '../drawings/elevation.js';
import { exportPdf } from '../drawings/exportPdf.js';
import { createPlan } from '../drawings/plan.js';
import { createPanZoom } from './panZoom.js';

export function createDrawingsPanel(house, container) {
  const plan = createPlan(house);

  const sheets = [
    { id: 'plan', label: 'Floor plan', node: plan.element, caption: 'Red marker = you.' },
    ...ELEVATIONS.map(({ side, title, number }) => ({
      id: side,
      label: side[0].toUpperCase() + side.slice(1),
      node: createElevation(house, side, title, number),
      caption: '',
    })),
  ];

  const bar = document.createElement('div');
  bar.className = 'drawer-bar';
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  tabs.setAttribute('role', 'tablist');
  const tools = document.createElement('div');
  tools.className = 'tools';
  bar.append(tabs, tools);

  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  const stage = document.createElement('div');
  stage.className = 'sheet-stage';
  sheet.append(stage);
  const caption = document.createElement('p');
  caption.className = 'caption';
  container.append(bar, sheet, caption);

  const zoom = createPanZoom(sheet, stage);

  function show(id) {
    const current = sheets.find((s) => s.id === id);
    stage.replaceChildren(current.node);
    caption.textContent = `${current.caption} Scroll to zoom · drag to pan`.trim();
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    zoom.reset();
  }

  for (const { id, label } of sheets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = id;
    button.textContent = label;
    button.addEventListener('click', () => show(id));
    tabs.append(button);
  }

  const tool = (label, title, onClick) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.addEventListener('click', onClick);
    tools.append(button);
    return button;
  };
  tool('−', 'Zoom out', zoom.zoomOut);
  tool('+', 'Zoom in', zoom.zoomIn);
  tool('Fit', 'Reset zoom', zoom.reset);
  tool('Export PDF', 'Export all sheets as a PDF (A3, 1:50)', () => exportPdf(`${house.name} drawings`, sheets.map((s) => s.node)));
  const fullButton = tool('Full screen', 'Toggle full screen', () => setFullscreen(!container.classList.contains('drawer--full')));

  function setFullscreen(on) {
    container.classList.toggle('drawer--full', on);
    fullButton.textContent = on ? 'Exit full screen' : 'Full screen';
    if (on && container.requestFullscreen) container.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement === container) document.exitFullscreen();
  }

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && container.classList.contains('drawer--full')) setFullscreen(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && container.classList.contains('drawer--full')) setFullscreen(false);
  });

  show('plan');

  return {
    get isOpen() {
      return !container.hidden;
    },
    setOpen(open) {
      container.hidden = !open;
      if (!open) setFullscreen(false);
    },
    setMarker: plan.setMarker,
    setFurnitureVisible: plan.setFurnitureVisible,
  };
}
