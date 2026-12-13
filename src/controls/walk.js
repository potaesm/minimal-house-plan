import * as THREE from 'three';
import { moveWithCollisions, WALKER_RADIUS } from '../model/geometry.js';

const EYE_HEIGHT = 1.6;
const WALK_SPEED = 1.8;
const RUN_SPEED = 3.6;
const TURN_SPEED = 1.8;
const LOOK_SENSITIVITY = 0.0035;
const BOUNDS = 25;
const TAP_MOVE = 10;
const DOUBLE_TAP_MS = 350;
const DOUBLE_TAP_DISTANCE = 30;
const ARRIVE_DISTANCE = 0.08;
const FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const KEY_ACTIONS = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
};

// First-person controller: WASD / arrows to move, drag to look, double-tap (or double-click) the floor to walk there;
// collides with walls and furniture.
export class WalkControls {
  constructor(camera, domElement, colliders) {
    this.camera = camera;
    this.dom = domElement;
    this.colliders = colliders;
    this.enabled = false;
    this.yaw = 0;
    this.pitch = 0;
    this.position = { x: 0, z: 0 };
    this.active = new Set();
    this.drag = null;
    this.goal = null;
    this.lastTap = null;
    this.raycaster = new THREE.Raycaster();

    this.onKeyDown = (e) => this.setKey(e, true);
    this.onKeyUp = (e) => this.setKey(e, false);
    this.onPointerDown = (e) => {
      if (this.drag) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, time: performance.now() };
      this.dom.setPointerCapture?.(e.pointerId);
    };
    this.onPointerMove = (e) => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      this.yaw += (e.clientX - this.drag.x) * LOOK_SENSITIVITY;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch + (e.clientY - this.drag.y) * LOOK_SENSITIVITY));
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    };
    this.onPointerUp = (e) => {
      const drag = this.drag;
      if (!drag || drag.id !== e.pointerId) return;
      this.drag = null;
      if (e.type === 'pointercancel') return;
      const now = performance.now();
      const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (moved > TAP_MOVE || now - drag.time > DOUBLE_TAP_MS) return (this.lastTap = null);
      const previous = this.lastTap;
      if (previous && now - previous.time < DOUBLE_TAP_MS && Math.hypot(e.clientX - previous.x, e.clientY - previous.y) < DOUBLE_TAP_DISTANCE) {
        this.lastTap = null;
        this.walkToPoint(e.clientX, e.clientY);
      } else {
        this.lastTap = { x: e.clientX, y: e.clientY, time: now };
      }
    };
  }

  setKey(e, down) {
    const action = KEY_ACTIONS[e.code];
    if (action) {
      this.setAction(action, down);
      e.preventDefault();
    }
    this.running = e.shiftKey;
  }

  // Start walking to the floor point under the screen position.
  walkToPoint(clientX, clientY) {
    const rect = this.dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(FLOOR, new THREE.Vector3());
    if (!hit) return;
    this.goal = { x: Math.max(-BOUNDS, Math.min(BOUNDS, hit.x)), z: Math.max(-BOUNDS, Math.min(BOUNDS, hit.z)) };
  }

  setAction(action, down) {
    if (down) this.goal = null;
    if (down) this.active.add(action);
    else this.active.delete(action);
  }

  enable({ position: [x, z], look: [lx, lz], pitch = 0 }) {
    this.enabled = true;
    this.position = { x, z };
    this.yaw = Math.atan2(-(lx - x), -(lz - z));
    this.pitch = pitch;
    this.camera.rotation.order = 'YXZ';
    this.updateFov();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.dom.addEventListener('pointerdown', this.onPointerDown);
    this.dom.addEventListener('pointermove', this.onPointerMove);
    this.dom.addEventListener('pointerup', this.onPointerUp);
    this.dom.addEventListener('pointercancel', this.onPointerUp);
    this.apply();
  }

  disable() {
    this.enabled = false;
    this.active.clear();
    this.drag = null;
    this.goal = null;
    this.lastTap = null;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.dom.removeEventListener('pointerdown', this.onPointerDown);
    this.dom.removeEventListener('pointermove', this.onPointerMove);
    this.dom.removeEventListener('pointerup', this.onPointerUp);
    this.dom.removeEventListener('pointercancel', this.onPointerUp);
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
  }

  // Wider vertical field of view on portrait screens so the room still fills the view.
  updateFov() {
    const fov = this.camera.aspect < 1 ? 85 : 70;
    if (this.camera.fov === fov) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    if (!this.enabled) return;
    this.updateFov();
    this.walkToGoal(dt);
    const a = this.active;
    this.yaw += ((a.has('turnLeft') ? 1 : 0) - (a.has('turnRight') ? 1 : 0)) * TURN_SPEED * dt;
    const forward = (a.has('forward') ? 1 : 0) - (a.has('back') ? 1 : 0);
    const strafe = (a.has('right') ? 1 : 0) - (a.has('left') ? 1 : 0);
    if (forward || strafe) {
      const length = Math.hypot(forward, strafe);
      const step = ((this.running ? RUN_SPEED : WALK_SPEED) * dt) / length;
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      const dx = (-sin * forward + cos * strafe) * step;
      const dz = (-cos * forward - sin * strafe) * step;
      this.position = moveWithCollisions(this.position, dx, dz, this.colliders, WALKER_RADIUS);
      this.position.x = Math.max(-BOUNDS, Math.min(BOUNDS, this.position.x));
      this.position.z = Math.max(-BOUNDS, Math.min(BOUNDS, this.position.z));
    }
    this.apply();
  }

  walkToGoal(dt) {
    if (!this.goal) return;
    const dx = this.goal.x - this.position.x;
    const dz = this.goal.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < ARRIVE_DISTANCE) return (this.goal = null);
    const targetYaw = Math.atan2(-dx, -dz);
    const turn = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
    this.yaw += turn * Math.min(1, dt * 6);
    this.pitch += (0 - this.pitch) * Math.min(1, dt * 3);
    const step = Math.min(distance, WALK_SPEED * dt);
    const next = moveWithCollisions(this.position, (dx / distance) * step, (dz / distance) * step, this.colliders, WALKER_RADIUS);
    if (Math.hypot(next.x - this.position.x, next.z - this.position.z) < step * 0.2) this.goal = null;
    this.position = next;
  }

  apply() {
    this.camera.position.set(this.position.x, EYE_HEIGHT, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
