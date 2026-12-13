const touch = window.matchMedia('(pointer: coarse)').matches;
const HINTS = touch
  ? { orbit: 'Drag to rotate · pinch to zoom', walk: 'Double-tap to walk · drag to look' }
  : { orbit: 'Drag to rotate · scroll to zoom', walk: 'WASD or double-click to move · drag to look' };

export function initToolbar({ house, nav, scene, drawings, onFurniture }) {
  const $ = (selector) => document.querySelector(selector);
  const modeButtons = document.querySelectorAll('[data-mode]');
  const hint = $('#hint');
  const hud = $('#hud-room');
  const dpad = $('#dpad');

  const press = (button, on) => button.setAttribute('aria-pressed', String(on));

  function syncMode(mode) {
    modeButtons.forEach((b) => press(b, b.dataset.mode === mode));
    hint.textContent = HINTS[mode];
    hud.hidden = mode !== 'walk';
    dpad.hidden = mode !== 'walk';
    if (mode !== 'walk') drawings.setMarker(null);
  }

  modeButtons.forEach((b) =>
    b.addEventListener('click', () => (b.dataset.mode === 'walk' ? nav.walkTo('entrance') : nav.showOutside())),
  );
  nav.onChange(syncMode);
  syncMode(nav.mode);

  const viewpoints = $('#viewpoints');
  for (const v of house.viewpoints) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = v.label;
    button.addEventListener('click', () => nav.walkTo(v.id));
    viewpoints.append(button);
  }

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

  dpad.querySelectorAll('[data-action]').forEach((button) => {
    const set = (down) => nav.setAction(button.dataset.action, down);
    button.addEventListener('pointerdown', () => set(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => button.addEventListener(type, () => set(false)));
  });

  return {
    setRoomName(name) {
      if (hud.textContent !== name) hud.textContent = name;
    },
  };
}
