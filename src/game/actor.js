// A person you see: a friend, the computer friend, or the bhoot who looks like one of them.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { glb, thing } from './kit.js';

export const WHO = ['arjun', 'priya', 'raju', 'simran', 'uncle', 'daadi'];
const UP = new THREE.Vector3(0, 1, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const skins = {}, bone = (o, n) => o.getObjectByName(n) || o.getObjectByName(n.replace('.', ''));

export class Actor extends THREE.Group {
  static async make(who, shadows = true) {
    const [g, moves, hen] = await Promise.all([glb(`people/${who}`), glb('people/moves'), thing('chicken', { shadow: shadows })]);
    return new Actor(who, clone(g.scene), moves.animations, hen, shadows);
  }
  constructor(who, body, moves, hen, shadows) {
    super(); this.who = who; this.body = body; this.hen = hen; hen.visible = false; this.add(body, hen); this.t = Math.random() * 9; this.backward = false; this.wave = 0; this.dance = 0; this.chick = false; this.hold = null; this.push = 0; this.torch = false;
    body.traverse((m) => {
      if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = shadows; m.receiveShadow = shadows; const map = m.material.map;
      m.material = skins[who] ||= new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.075 });
    });
    this.b = {}; for (const k of ['hips', 'chest', 'head', 'upperarm.l', 'upperarm.r', 'lowerarm.l', 'lowerarm.r', 'wrist.l', 'wrist.r', 'hand.l', 'hand.r', 'foot.l', 'foot.r', 'upperleg.l', 'upperleg.r']) this.b[k] = bone(body, k);
    this.mix = new THREE.AnimationMixer(body); this.act = {}; for (const n of ['Idle', 'Walking_A', 'Running_A', 'Cheer', 'Jump_Full_Short']) { const c = moves.find((a) => a.name === n); if (c) { const a = this.mix.clipAction(c); a.play(); a.weight = n === 'Idle' ? 1 : 0; this.act[n] = a; } }
    // the torch in the right hand, with a soft beam that everybody can see
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.26, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3a4470' })), lens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 12).translate(0, 0, 0.132), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.7) }));
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.62, 3.2, 20, 1, true).translate(0, -1.6, 0).rotateX(-Math.PI / 2).translate(0, 0, 0.13), beamLook()); this.lamp = new THREE.Group(); this.lamp.add(lamp, lens, beam); this.lens = lens; this.beam = beam; beam.renderOrder = 6; this.add(this.lamp);
    this.pose = { walk: 0, run: 0, jump: 0 }; this.aim = 0;
  }
  // point an arm bone towards a direction, given in the space of this person
  point(name, next, x, y, z, k = 1) {
    const a = this.b[name], c = this.b[next]; if (!a || !c || k <= 0) return; a.updateWorldMatrix(true, false); c.updateWorldMatrix(false, false);
    v1.setFromMatrixPosition(a.matrixWorld); v2.setFromMatrixPosition(c.matrixWorld).sub(v1).normalize(); v3.set(x, y, z).normalize().applyQuaternion(this.getWorldQuaternion(q3));
    q1.setFromUnitVectors(v2, v3); if (k < 1) q1.slerp(q2.identity(), 1 - k); a.parent.getWorldQuaternion(q2); a.quaternion.premultiply(q2.clone().invert().multiply(q1).multiply(q2)); a.updateMatrixWorld(true);
  }
  arm(s, up, low, k = 1) { const x = s === 'l' ? 1 : -1; this.point(`upperarm.${s}`, `lowerarm.${s}`, up[0] * x, up[1], up[2], k); this.point(`lowerarm.${s}`, `wrist.${s}`, low[0] * x, low[1], low[2], k); }
  update(dt, speed = 0) {
    this.t += dt; const p = this.pose, to = (a, b, k) => a + (b - a) * Math.min(1, dt * k), t = this.t;
    this.hen.visible = this.chick; this.body.visible = !this.chick; this.lamp.visible = !this.chick && this.torch;
    if (this.chick) { const m = Math.min(1, speed / 2); this.hen.position.y = Math.abs(Math.sin(t * 11)) * 0.09 * m; this.hen.rotation.set(0.08 * Math.sin(t * 22) * m + (m < 0.1 ? Math.max(0, Math.sin(t * 1.7) - 0.7) * 1.4 : 0), 0.12 * Math.sin(t * 2) * (1 - m), 0.1 * Math.sin(t * 11) * m); return; }
    p.walk = to(p.walk, Math.min(1, speed / 1.2), 9); const cheer = this.dance > 0 ? 1 : 0; p.cheer = to(p.cheer || 0, cheer, 8);
    const A = this.act, w = p.walk * (1 - p.cheer); A.Idle.weight = (1 - p.walk) * (1 - p.cheer); A.Walking_A.weight = w; A.Running_A.weight = 0; A.Cheer.weight = p.cheer; A.Walking_A.timeScale = Math.max(0.5, speed / 1.75) * 1.05; A.Cheer.timeScale = 1.6; this.mix.update(dt);
    if (this.dance > 0) { this.dance -= dt; this.body.rotation.y += dt * 7; this.body.position.y = Math.abs(Math.sin(t * 9)) * 0.16; } else { this.body.rotation.y = 0; this.body.position.y = 0; }
    this.updateMatrixWorld(true);
    if (this.dance <= 0) {
      if (this.hold) { this.arm('l', [0.32, -0.62, 0.55], [-0.35, 0.05, 1]); this.arm('r', [0.32, -0.62, 0.55], [-0.35, 0.05, 1]); }
      else if (this.push) { const q = Math.sin(t * 6) * 0.06; this.arm('l', [0.22, -0.1 + q, 1], [0, 0.02, 1]); this.arm('r', [0.22, -0.1 - q, 1], [0, 0.02, 1]); }
      else {
        if (this.grab) { this.arm('l', [0.3, 0.05, 1], [-0.12, 0.1, 1], this.grab); this.arm('r', [0.3, 0.05, 1], [-0.12, 0.1, 1], this.grab); }
        else if (this.torch) this.arm('r', [0.42, -0.85, 0.32], [0.02, this.aim * 0.8, 1]);
        if (this.wave > 0) { this.wave -= dt; const k = Math.min(1, this.wave * 5, (2.4 - this.wave) * 5 + 0.2); this.arm('l', [1, 0.42, 0.15], [0.35 + Math.sin(t * 13) * 0.55, 1, 0.1], Math.max(0, k)); }
      }
    }
    if (this.backward) for (const s of ['l', 'r']) { const f = this.b[`foot.${s}`]; f.parent.getWorldQuaternion(q2); q1.setFromAxisAngle(UP, Math.PI + (s === 'l' ? -0.42 : 0.42)); f.quaternion.premultiply(q2.clone().invert().multiply(q1).multiply(q2)); f.updateMatrixWorld(true); }
    if (this.lamp.visible) { const h = this.b['hand.r'] || this.b['wrist.r']; h.updateWorldMatrix(true, false); v1.setFromMatrixPosition(h.matrixWorld); this.worldToLocal(v1); this.lamp.position.copy(v1).add(v2.set(0, 0.02, 0.1)); this.lamp.rotation.set(-this.aim, 0, 0); }
  }
  // where a held part goes
  handSpot(out) { return out.set(0, 0.86 + Math.sin(this.t * 9) * 0.012 * this.pose.walk, 0.5); }
}
let beamMat; function beamLook() {
  if (beamMat) return beamMat; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 64); a.addColorStop(0, '#fff3cf'); a.addColorStop(0.35, '#5a4d33'); a.addColorStop(1, '#000'); g.fillStyle = a; g.fillRect(0, 0, 4, 64); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
  return (beamMat = new THREE.MeshBasicMaterial({ map: m, color: new THREE.Color(0.15, 0.14, 0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
}
