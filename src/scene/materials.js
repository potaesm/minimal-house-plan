import * as THREE from 'three';

const solid = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });

export const materials = {
  wall: solid('#d6bc98'),
  dado: solid('#6b4a32'),
  roof: solid('#5a5a5e', { roughness: 0.75 }),
  ceiling: solid('#f6f4ee'),
  soffit: solid('#d6c0a0'),
  slab: solid('#a89c8b'),
  apron: solid('#bdb2a1', { roughness: 0.95 }),
  downlight: new THREE.MeshBasicMaterial({ color: '#fff3d6' }),
  ground: solid('#98a374', { roughness: 1 }),
  wood: solid('#cfae84', { roughness: 0.6 }),
  tile: solid('#dde1e3', { roughness: 0.4 }),
  timber: solid('#a8764a'),
  timberShade: solid('#4f3220'),
  frame: solid('#2b2e33', { roughness: 0.5, metalness: 0.2 }),
  fabric: solid('#7d8a94'),
  rug: solid('#e4ddd0'),
  linen: solid('#f7f7f4'),
  ceramic: solid('#fbfbfb', { roughness: 0.25 }),
  stone: solid('#8e8f8c'),
  wet: solid('#c7d2d8', { roughness: 0.35 }),
  mirror: solid('#d5e6ef', { roughness: 0.08, metalness: 0.4 }),
  screen: solid('#0d0f12', { roughness: 0.2, metalness: 0.3 }),
  cabinetDoor: solid('#c4986b'),
  wardrobe: solid('#e9e3d7'),
  steel: solid('#c4c8cc', { roughness: 0.3, metalness: 0.7 }),
  glass: new THREE.MeshStandardMaterial({
    color: '#bfe3f2',
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.1,
    depthWrite: false,
  }),
};
