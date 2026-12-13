import { getLang, onLangChange, setLang, t, translateDocument } from '../i18n/index.js';

const touch = window.matchMedia('(pointer: coarse)').matches;
const hintFor = (mode) => t(`hint.${mode}.${touch ? 'touch' : 'mouse'}`);

export function initToolbar({ house, nav, scene, drawings, onFurniture }) {
  const $ = (selector) => document.querySelector(selector);
  const modeButtons = document.querySelectorAll('[data-mode]');
  const hint = $('#hint');
  const hud = $('#hud-room');
  const dpad = $('#dpad');

  const press = (button, on) => button.setAttribute('aria-pressed', String(on));

  function syncMode(mode) {
    modeButtons.forEach((b) => press(b, b.dataset.mode === mode));
    hint.textContent = hintFor(mode);
    hud.hidden = mode === 'orbit';
    dpad.hidden = mode === 'orbit';
    if (mode === 'orbit') drawings.setMarker(null);
  }

  modeButtons.forEach((b) =>
    b.addEventListener('click', () => {
      const { mode } = b.dataset;
      if (mode === 'orbit') nav.showOutside();
      else nav.setThirdPerson(mode === 'third');
    }),
  );
  nav.onChange(syncMode);
  syncMode(nav.mode);

  const viewpoints = $('#viewpoints');
  for (const v of house.viewpoints) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.i18n = `vp.${v.id}`;
    button.addEventListener('click', () => nav.walkTo(v.id));
    viewpoints.append(button);
  }

  let roomId = null;
  const showRoom = () => {
    if (roomId) hud.textContent = t(`room.${roomId}`);
  };

  function refreshLanguage() {
    translateDocument();
    document.title = house.name;
    hint.textContent = hintFor(nav.mode);
    showRoom();
    drawings.refreshLanguage();
  }
  const langButton = $('#lang-switch');
  langButton.addEventListener('click', () => setLang(getLang() === 'th' ? 'en' : 'th'));
  onLangChange(refreshLanguage);
  translateDocument();
  document.title = house.name;
  hint.textContent = hintFor(nav.mode);

  const toggle = (selector, apply) => {
    const button = $(selector);
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      press(button, on);
      apply(on);
    });
  };
  toggle('#toggle-roof', (on) => (scene.roof.visible = on));
  toggle('#toggle-furniture', (on) => {
    scene.furniture.visible = on;
    drawings.setFurnitureVisible(on);
    onFurniture(on);
  });
  toggle('#toggle-drawings', (on) => drawings.setOpen(on));
  drawings.onClose(() => {
    press($('#toggle-drawings'), false);
    drawings.setOpen(false);
  });

  const bar = $('.toolbar');
  new ResizeObserver(() => document.documentElement.style.setProperty('--toolbar-h', `${bar.offsetHeight}px`)).observe(bar);

  dpad.querySelectorAll('[data-action]').forEach((button) => {
    const set = (down) => nav.setAction(button.dataset.action, down);
    button.addEventListener('pointerdown', () => set(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => button.addEventListener(type, () => set(false)));
  });

  return {
    setRoom(id) {
      if (id === roomId) return;
      roomId = id;
      showRoom();
    },
  };
}
