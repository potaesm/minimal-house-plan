import * as THREE from 'three';
import { findPath, moveWithCollisions, WALKER_RADIUS } from '../model/geometry.js';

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
const TAP_WALK_SPEED = 1.5;
const MAX_TAP_WALK = 2.0;
const STUCK_SECONDS = 0.4;
const THIRD_DISTANCE = 2.4;
const THIRD_HEAD = 1.45;
const THIRD_CLEARANCE = 0.15;
const THIRD_CEILING = 2.5;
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
  constructor(camera, domElement, colliders, { avatar = null, cameraBlockers = [], footprint = [0, 0], floorAt = () => 0 } = {}) {
    this.camera = camera;
    this.dom = domElement;
    this.colliders = colliders;
    this.avatar = avatar;
    this.cameraBlockers = cameraBlockers;
    this.footprint = footprint;
    this.floorAt = floorAt;
    this.third = false;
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
    const target = { x: Math.max(-BOUNDS, Math.min(BOUNDS, hit.x)), z: Math.max(-BOUNDS, Math.min(BOUNDS, hit.z)) };
    this.goal = this.planWalk(target);
    this.stuck = 0;
  }

  // Waypoints toward the target, cut to a short hop so each double-tap moves a little, like street-view navigation.
  planWalk(target) {
    const path = findPath(this.position, target, this.colliders, WALKER_RADIUS);
    if (!path || !path.length) return null;
    const hop = [];
    let left = MAX_TAP_WALK;
    let from = this.position;
    for (const point of path) {
      const length = Math.hypot(point.x - from.x, point.z - from.z);
      if (length >= left) {
        const t = left / length;
        hop.push({ x: from.x + (point.x - from.x) * t, z: from.z + (point.z - from.z) * t });
        return hop;
      }
      hop.push(point);
      left -= length;
      from = point;
    }
    return hop;
  }

  setAction(action, down) {
    if (down) this.goal = null;
    if (down) this.active.add(action);
    else this.active.delete(action);
  }

  enable({ position: [x, z], look: [lx, lz], pitch = 0 }, third = false) {
    this.enabled = true;
    this.third = third;
    this.position = { x, z };
    this.yaw = Math.atan2(-(lx - x), -(lz - z));
    this.pitch = third ? Math.max(pitch, 0.3) : pitch;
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
    if (this.avatar) this.avatar.visible = false;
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
    const waypoint = this.goal[0];
    const dx = waypoint.x - this.position.x;
    const dz = waypoint.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < ARRIVE_DISTANCE) {
      this.goal.shift();
      if (!this.goal.length) this.goal = null;
      return;
    }
    const targetYaw = Math.atan2(-dx, -dz);
    const turn = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
    this.yaw += turn * Math.min(1, dt * 6);
    this.pitch += (0 - this.pitch) * Math.min(1, dt * 3);
    const step = Math.min(distance, TAP_WALK_SPEED * dt);
    const next = moveWithCollisions(this.position, (dx / distance) * step, (dz / distance) * step, this.colliders, WALKER_RADIUS);
    const moved = Math.hypot(next.x - this.position.x, next.z - this.position.z);
    this.stuck = moved < step * 0.3 ? this.stuck + dt : 0;
    this.position = next;
    if (this.stuck > STUCK_SECONDS) this.goal = null;
  }

  // Whether the camera, kept clear of walls, may sit at this point.
  cameraClear(x, z) {
    return !this.cameraBlockers.some(
      (b) => x > b.minX - THIRD_CLEARANCE && x < b.maxX + THIRD_CLEARANCE && z > b.minZ - THIRD_CLEARANCE && z < b.maxZ + THIRD_CLEARANCE,
    );
  }

  apply() {
    const { x, z } = this.position;
    const floor = this.floorAt(x, z);
    if (!this.third) {
      this.camera.position.set(x, EYE_HEIGHT + floor, z);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      return;
    }
    this.pitch = Math.max(-0.15, Math.min(1.2, this.pitch));
    const cosP = Math.cos(this.pitch);
    const dir = [Math.sin(this.yaw) * cosP, Math.sin(this.pitch), Math.cos(this.yaw) * cosP];
    let t = 0;
    while (t < 1 && this.cameraClear(x + dir[0] * THIRD_DISTANCE * (t + 0.04), z + dir[2] * THIRD_DISTANCE * (t + 0.04))) t += 0.04;
    const reach = THIRD_DISTANCE * t;
    let y = THIRD_HEAD + dir[1] * reach;
    const cx = x + dir[0] * reach;
    const cz = z + dir[2] * reach;
    if (cx > 0 && cx < this.footprint[0] && cz > 0 && cz < this.footprint[1]) y = Math.min(y, THIRD_CEILING);
    this.camera.position.set(cx, Math.max(0.3, y), cz);
    this.camera.lookAt(x - Math.sin(this.yaw) * 1.2, 1.2, z - Math.cos(this.yaw) * 1.2);
    if (this.avatar) {
      this.avatar.position.set(x, floor, z);
      this.avatar.rotation.y = this.yaw;
      this.avatar.visible = reach > 0.7;
    }
  }
}
