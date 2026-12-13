const MIN_SCALE = 1;
const MAX_SCALE = 10;

// Wheel / pinch zoom around the pointer, drag to pan, double-click to reset. Zoom is never below "fit".
export function createPanZoom(viewport, content) {
  const view = { scale: 1, x: 0, y: 0 };
  const pointers = new Map();
  let pinchDistance = 0;

  function apply() {
    const { width, height } = viewport.getBoundingClientRect();
    view.x = Math.min(0, Math.max(width - width * view.scale, view.x));
    view.y = Math.min(0, Math.max(height - height * view.scale, view.y));
    content.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  }

  function zoomAt(factor, cx, cy) {
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
    const ratio = scale / view.scale;
    view.x = cx - (cx - view.x) * ratio;
    view.y = cy - (cy - view.y) * ratio;
    view.scale = scale;
    apply();
  }

  const local = (e) => {
    const rect = viewport.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };
  const centre = () => {
    const { width, height } = viewport.getBoundingClientRect();
    return [width / 2, height / 2];
  };

  function reset() {
    Object.assign(view, { scale: 1, x: 0, y: 0 });
    apply();
  }

  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.002), ...local(e));
    },
    { passive: false },
  );

  viewport.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    viewport.setPointerCapture(e.pointerId);
    pinchDistance = 0;
  });

  viewport.addEventListener('pointermove', (e) => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) {
      view.x += e.clientX - previous[0];
      view.y += e.clientY - previous[1];
      apply();
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const rect = viewport.getBoundingClientRect();
      if (pinchDistance) zoomAt(distance / pinchDistance, (a[0] + b[0]) / 2 - rect.left, (a[1] + b[1]) / 2 - rect.top);
      pinchDistance = distance;
    }
  });

  const release = (e) => {
    pointers.delete(e.pointerId);
    pinchDistance = 0;
  };
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('dblclick', reset);
  new ResizeObserver(apply).observe(viewport);

  return {
    zoomIn: () => zoomAt(1.5, ...centre()),
    zoomOut: () => zoomAt(1 / 1.5, ...centre()),
    reset,
    get scale() {
      return view.scale;
    },
  };
}
