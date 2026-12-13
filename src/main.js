import '@fontsource/noto-serif-thai/thai-400.css';
import '@fontsource/noto-serif-thai/thai-600.css';
import '@fontsource/noto-serif-thai/thai-700.css';
import './style.css';
import { Navigation } from './controls/navigation.js';
import { HOUSE } from './data/house.js';
import { fixedColliders, looseFurnitureColliders, roomAt, wallColliders } from './model/geometry.js';
import { buildAvatar } from './scene/avatar.js';
import { buildHouse } from './scene/buildHouse.js';
import { createStage } from './scene/stage.js';
import { createDrawingsPanel } from './ui/drawingsPanel.js';
import { initToolbar } from './ui/toolbar.js';

const canvas = document.getElementById('scene');
const stage = createStage(canvas, HOUSE);
const house = buildHouse(HOUSE);
const avatar = buildAvatar();
stage.scene.add(house.root, avatar);

const wallBoxes = wallColliders(HOUSE);
const fixedBoxes = [...wallBoxes, ...fixedColliders(HOUSE)];
const looseBoxes = looseFurnitureColliders(HOUSE);
const colliders = [...fixedBoxes, ...looseBoxes];

const nav = new Navigation({
  camera: stage.camera,
  domElement: canvas,
  house: HOUSE,
  colliders,
  avatar,
  cameraBlockers: wallBoxes,
});
const drawings = createDrawingsPanel(HOUSE, document.getElementById('drawings'));
const toolbar = initToolbar({
  house: HOUSE,
  nav,
  scene: house,
  drawings,
  onFurniture: (on) => colliders.splice(0, colliders.length, ...fixedBoxes, ...(on ? looseBoxes : [])),
});

stage.onFrame((dt) => {
  nav.update(dt);
  const pose = nav.walkPose;
  if (!pose) return;
  toolbar.setRoom(roomAt(HOUSE, pose.x, pose.z)?.id ?? 'outside');
  if (drawings.isOpen) drawings.setMarker(pose);
});
