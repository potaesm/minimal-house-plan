import { createElevation, ELEVATIONS } from '../drawings/elevation.js';
import { exportPdf } from '../drawings/exportPdf.js';
import { createPlan } from '../drawings/plan.js';
import { t } from '../i18n/index.js';
import { ICONS } from './icons.js';
import { createPanZoom } from './panZoom.js';

export function createDrawingsPanel(house, container) {
  let plan;
  let sheets;
  let currentId = 'plan';
  let pose = null;
  let furnitureVisible = true;

  function build() {
    plan = createPlan(house);
    plan.setFurnitureVisible(furnitureVisible);
    plan.setMarker(pose);
    sheets = [
      { id: 'plan', label: t('tab.plan'), node: plan.element, caption: t('caption.plan') },
      ...ELEVATIONS.map(({ side, number }) => ({
        id: side,
        label: t(`tab.${side}`),
        node: createElevation(house, side, t(`elev.${side}`), number),
        caption: '',
      })),
    ];
  }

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
  const closeListeners = [];

  function show(id, reset = true) {
    currentId = id;
    const current = sheets.find((s) => s.id === id);
    stage.replaceChildren(current.node);
    caption.textContent = `${current.caption} ${t('caption.pan')}`.trim();
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    if (reset) zoom.reset();
  }

  const iconButton = (name, labelKey, onClick) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-button';
    button.innerHTML = ICONS[name];
    button.addEventListener('click', onClick);
    tools.append(button);
    const setLabel = (key) => {
      button.title = t(key);
      button.setAttribute('aria-label', t(key));
    };
    setLabel(labelKey);
    return { button, setLabel, setIcon: (n) => (button.innerHTML = ICONS[n]) };
  };

  const zoomOutTool = iconButton('zoomOut', 'tool.zoomOut', zoom.zoomOut);
  const zoomInTool = iconButton('zoomIn', 'tool.zoomIn', zoom.zoomIn);
  const fitTool = iconButton('fit', 'tool.fit', zoom.reset);
  const pdfTool = iconButton('pdf', 'tool.pdf', () => exportPdf(`${house.name} ${t('pdf.title')}`, sheets.map((s) => s.node)));
  const fullTool = iconButton('full', 'tool.full', () => setFullscreen(!container.classList.contains('drawer--full')));
  const closeTool = iconButton('close', 'tool.close', () => closeListeners.forEach((fn) => fn()));

  function setFullscreen(on) {
    container.classList.toggle('drawer--full', on);
    fullTool.setIcon(on ? 'exitFull' : 'full');
    fullTool.setLabel(on ? 'tool.exitFull' : 'tool.full');
    if (on && container.requestFullscreen) container.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement === container) document.exitFullscreen();
  }

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && container.classList.contains('drawer--full')) setFullscreen(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && container.classList.contains('drawer--full')) setFullscreen(false);
  });

  function renderTabs() {
    tabs.replaceChildren(
      ...sheets.map(({ id, label }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.id = id;
        button.textContent = label;
        button.addEventListener('click', () => show(id));
        return button;
      }),
    );
  }

  function relabelTools() {
    zoomOutTool.setLabel('tool.zoomOut');
    zoomInTool.setLabel('tool.zoomIn');
    fitTool.setLabel('tool.fit');
    pdfTool.setLabel('tool.pdf');
    closeTool.setLabel('tool.close');
    fullTool.setLabel(container.classList.contains('drawer--full') ? 'tool.exitFull' : 'tool.full');
    container.setAttribute('aria-label', t('drawings.label'));
  }

  build();
  renderTabs();
  relabelTools();
  show('plan');

  return {
    get isOpen() {
      return !container.hidden;
    },
    setOpen(open) {
      container.hidden = !open;
      if (!open) setFullscreen(false);
    },
    onClose: (fn) => closeListeners.push(fn),
    // Redraws every sheet in the current language, keeping the open tab and zoom.
    refreshLanguage() {
      build();
      renderTabs();
      relabelTools();
      show(currentId, false);
    },
    setMarker(next) {
      pose = next;
      plan.setMarker(next);
    },
    setFurnitureVisible(on) {
      furnitureVisible = on;
      plan.setFurnitureVisible(on);
    },
  };
}
