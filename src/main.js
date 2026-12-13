import './style.css';
import { Navigation } from './controls/navigation.js';
import { HOUSE } from './data/house.js';
import { furnitureColliders, roomAt, wallColliders } from './model/geometry.js';
import { buildHouse } from './scene/buildHouse.js';
import { createStage } from './scene/stage.js';
import { createDrawingsPanel } from './ui/drawingsPanel.js';
import { initToolbar } from './ui/toolbar.js';

const canvas = document.getElementById('scene');
const stage = createStage(canvas, HOUSE);
const house = buildHouse(HOUSE);
stage.scene.add(house.root);

const wallBoxes = wallColliders(HOUSE);
const furnitureBoxes = furnitureColliders(HOUSE);
const colliders = [...wallBoxes, ...furnitureBoxes];

const nav = new Navigation({
  camera: stage.camera,
  domElement: canvas,
  house: HOUSE,
  colliders,
});
const drawings = createDrawingsPanel(HOUSE, document.getElementById('drawings'));
const toolbar = initToolbar({
  house: HOUSE,
  nav,
  scene: house,
  drawings,
  onFurniture: (on) => colliders.splice(0, colliders.length, ...wallBoxes, ...(on ? furnitureBoxes : [])),
});

stage.onFrame((dt) => {
  nav.update(dt);
  const pose = nav.walkPose;
  if (!pose) return;
  toolbar.setRoomName(roomAt(HOUSE, pose.x, pose.z)?.label ?? 'Outside');
  if (drawings.isOpen) drawings.setMarker(pose);
});
