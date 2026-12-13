import * as THREE from 'three';

export function createStage(canvas, house) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfe2f0');
  scene.fog = new THREE.Fog('#cfe2f0', 35, 90);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
  addLights(scene, house);

  const frameCallbacks = [];
  const timer = new THREE.Timer();

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.1);
    frameCallbacks.forEach((fn) => fn(dt));
    renderer.render(scene, camera);
  });

  return { scene, camera, renderer, onFrame: (fn) => frameCallbacks.push(fn) };
}

function addLights(scene, house) {
  scene.add(new THREE.HemisphereLight('#e3eefa', '#8b8a7c', 1.1));

  const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
  sun.position.set(-6, 14, 9);
  sun.target.position.set(house.width / 2, 0, house.depth / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  scene.add(sun, sun.target);

  for (const [x, z] of [[0.9, 1.1], [4.0, 1.4], [1.6, 3.5], [5.2, 3.8], [3.75, 3.6]]) {
    const lamp = new THREE.PointLight('#ffd9a8', 6, 3.8, 2);
    lamp.position.set(x, 2.5, z);
    scene.add(lamp);
  }
}
