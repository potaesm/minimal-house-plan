import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WalkControls } from './walk.js';

const ORBIT_START = { position: [-8.5, 5.5, 9.5], target: [3, 1.4, 2.5] };

// Switches the camera between an outside orbit view and an inside walk-through.
export class Navigation {
  constructor({ camera, domElement, house, colliders }) {
    this.camera = camera;
    this.house = house;
    this.mode = 'orbit';
    this.listeners = [];

    this.orbit = new OrbitControls(camera, domElement);
    this.orbit.enableDamping = true;
    this.orbit.minDistance = 2;
    this.orbit.maxDistance = 40;
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.02;
    this.walkControls = new WalkControls(camera, domElement, colliders);
    this.resetOrbit();
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  resetOrbit() {
    this.camera.position.set(...ORBIT_START.position);
    this.orbit.target.set(...ORBIT_START.target);
    this.orbit.update();
  }

  showOutside() {
    if (this.mode === 'orbit') return;
    this.walkControls.disable();
    this.orbit.enabled = true;
    this.camera.rotation.order = 'XYZ';
    this.resetOrbit();
    this.mode = 'orbit';
    this.listeners.forEach((fn) => fn(this.mode));
  }

  walkTo(viewpointId = 'entrance') {
    const viewpoint = this.house.viewpoints.find((v) => v.id === viewpointId);
    this.orbit.enabled = false;
    if (this.mode === 'walk') this.walkControls.disable();
    this.walkControls.enable(viewpoint);
    this.mode = 'walk';
    this.listeners.forEach((fn) => fn(this.mode));
  }

  update(dt) {
    if (this.mode === 'walk') this.walkControls.update(dt);
    else this.orbit.update();
  }

  get walkPose() {
    return this.mode === 'walk' ? { ...this.walkControls.position, yaw: this.walkControls.yaw } : null;
  }

  setAction(action, down) {
    this.walkControls.setAction(action, down);
  }
}
