import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { floorLevelAt } from '../model/geometry.js';
import { WalkControls } from './walk.js';

const ORBIT_START = { position: [-8.5, 5.5, 9.5], target: [3, 1.4, 2.5] };

// Switches the camera between an outside orbit view and an inside walk-through.
export class Navigation {
  constructor({ camera, domElement, house, colliders, avatar, cameraBlockers }) {
    this.camera = camera;
    this.house = house;
    this.mode = 'orbit';
    this.listeners = [];

    this.orbit = new OrbitControls(camera, domElement);
    this.orbit.enableDamping = true;
    this.orbit.minDistance = 2;
    this.orbit.maxDistance = 40;
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.02;
    this.walkControls = new WalkControls(camera, domElement, colliders, {
      avatar,
      cameraBlockers,
      footprint: [house.width, house.depth],
      floorAt: (x, z) => floorLevelAt(house, x, z),
    });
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

  get walking() {
    return this.mode !== 'orbit';
  }

  walkTo(viewpointId = 'entrance', third = this.mode === 'third') {
    const viewpoint = this.house.viewpoints.find((v) => v.id === viewpointId);
    this.orbit.enabled = false;
    if (this.walking) this.walkControls.disable();
    this.walkControls.enable(viewpoint, third);
    this.mode = third ? 'third' : 'walk';
    this.listeners.forEach((fn) => fn(this.mode));
  }

  // Switch between first and third person without moving the walker.
  setThirdPerson(on) {
    if (!this.walking) return this.walkTo('entrance', on);
    if (this.walkControls.third === on) return;
    this.walkControls.third = on;
    if (on) this.walkControls.pitch = Math.max(this.walkControls.pitch, 0.3);
    else {
      this.walkControls.pitch = 0;
      if (this.walkControls.avatar) this.walkControls.avatar.visible = false;
    }
    this.mode = on ? 'third' : 'walk';
    this.listeners.forEach((fn) => fn(this.mode));
  }

  update(dt) {
    if (this.walking) this.walkControls.update(dt);
    else this.orbit.update();
  }

  get walkPose() {
    return this.walking ? { ...this.walkControls.position, yaw: this.walkControls.yaw } : null;
  }

  setAction(action, down) {
    this.walkControls.setAction(action, down);
  }
}
