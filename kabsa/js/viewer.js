import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

export class Viewer {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    el.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;

    this.camera = new THREE.PerspectiveCamera(32, 1, 1, 4000);
    this.camera.position.set(70, -110, 85);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0, 12);
    this.controls.minDistance = 30;
    this.controls.maxDistance = 600;
    this.controls.maxPolarAngle = Math.PI * 0.97; // can look from underneath (engraving)
    // Bambu Studio style: hold the wheel (middle button) to orbit, right button to pan, scroll to zoom
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN };
    this.controls.zoomToCursor = true;
    r.domElement.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
    r.domElement.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.7;
    r.domElement.addEventListener('pointerdown', () => { this.controls.autoRotate = false; this.fly = null; });
    r.domElement.addEventListener('wheel', () => { this.fly = null; }, { passive: true });

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd9c7b0, 1.1);
    this.scene.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(-60, -90, 160);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -90; sc.right = 90; sc.top = 90; sc.bottom = -90; sc.near = 10; sc.far = 400;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 6;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xfff1dd, 0.5);
    fill.position.set(90, 60, 60);
    this.scene.add(fill);
    const under = new THREE.DirectionalLight(0xffffff, 0.9); // lights the bottom face (engraving)
    under.position.set(-30, -50, -140);
    this.scene.add(under);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.ShadowMaterial({ opacity: 0.16 }));
    ground.receiveShadow = true;
    this.scene.add(ground);
    const grid = this.grid = new THREE.GridHelper(400, 40, 0xf2b35c, 0xf2d7b0);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = 0.02;
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    this.scene.add(grid);

    this.root = new THREE.Group();
    this.capG = new THREE.Group();
    this.baseG = new THREE.Group();
    this.root.add(this.capG, this.baseG);
    this.scene.add(this.root);

    this.view = 'assembled';
    this.capTarget = new THREE.Vector3();
    this.capPos = new THREE.Vector3();
    this.baseTarget = new THREE.Vector3();
    this.pressOffset = 0;
    this.pressT = -1;
    this.materials = new Map();
    this.fitted = false;

    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = () => { requestAnimationFrame(loop); this.tick(); };
    loop();
  }

  setTheme(dark) {
    this.grid.material.color && this.grid.material.dispose();
    this.scene.remove(this.grid);
    this.grid = new THREE.GridHelper(400, 40, dark ? 0x6b4a1e : 0xf2b35c, dark ? 0x3a2a40 : 0xf2d7b0);
    this.grid.rotation.x = Math.PI / 2; this.grid.position.z = 0.02;
    this.grid.material.transparent = true; this.grid.material.opacity = 0.55;
    this.scene.add(this.grid);
  }

  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px';
    this.renderer.domElement.style.height = h + 'px';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  material(color) {
    let m = this.materials.get(color);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.58, metalness: 0.0 });
      this.materials.set(color, m);
    }
    return m;
  }

  setModel(result, slotColors) {
    const dispose = (o) => o.traverse(c => { if (c.isMesh) c.geometry.dispose(); });
    for (const g of [this.capG, this.baseG]) for (const c of [...g.children]) { dispose(c); g.remove(c); }
    this.result = result;
    this.keyGroups = new Map();
    for (const p of result.parts) {
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p.vert, 3));
      geo.setIndex(new THREE.BufferAttribute(p.tri, 1));
      geo = toCreasedNormals(geo, Math.PI / 5);
      const mesh = new THREE.Mesh(geo, this.material(slotColors[p.slot] || '#cccccc'));
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.slot = p.slot;
      if (p.piece === 'cap') {
        let kg = this.keyGroups.get(p.key);
        if (!kg) { kg = new THREE.Group(); kg.userData.pressT = -1; this.keyGroups.set(p.key, kg); this.capG.add(kg); }
        kg.add(mesh);
      } else this.baseG.add(mesh);
    }
    this.nextKey = 0;
    this.layout(true);
    if (!this.fitted) { this.fitted = true; this.resize(); this.fit(); }
  }

  setColors(slotColors) {
    for (const g of [this.capG, this.baseG]) g.traverse(m => { if (m.isMesh) m.material = this.material(slotColors[m.userData.slot] || '#cccccc'); });
  }

  setView(v) { this.view = v; this.layout(false); }

  layout(instant) {
    const r = this.result; if (!r) return;
    const pl = r.plate || {};
    if (r.kind === 'tag') {
      this.baseTarget.set(0, 0, 0);
      this.capTarget.set(0, 0, 0);
    } else if (this.view === 'plate') {
      this.baseTarget.set(pl.base[0], pl.base[1], 0);
      this.capTarget.set(pl.cap[0], pl.cap[1], 0);
    } else {
      this.baseTarget.set(0, 0, 0);
      this.capTarget.set(0, 0, r.capZ + (this.view === 'exploded' ? 22 : 0));
    }
    if (instant) { this.capPos.copy(this.capTarget); this.baseG.position.copy(this.baseTarget); }
  }

  fit() {
    const r = this.result; if (!r) return;
    const rad = 0.5 * Math.hypot(r.size.w, r.size.d, r.size.h + 10);
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const dist = (rad / Math.sin(Math.min(vfov, hfov) / 2)) * 1.35;
    const dir = (r.kind === 'tag' ? new THREE.Vector3(0.18, -0.62, 0.95) : new THREE.Vector3(0.42, -0.78, 0.5)).normalize();
    this.controls.target.set(0, 0, r.size.h * 0.45);
    this.camera.position.copy(this.controls.target).addScaledVector(dir, dist);
    this.controls.update();
  }

  // smooth camera move; the user keeps full control afterwards
  flyTo(pos, target, ms = 900) {
    this.controls.autoRotate = false;
    this.fly = { p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: pos, t1: target, start: performance.now(), ms };
  }

  viewDistance() {
    const r = this.result; if (!r) return 120;
    const rad = 0.5 * Math.hypot(r.size.w, r.size.d, r.size.h + 10);
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    return (rad / Math.sin(Math.min(vfov, hfov) / 2)) * 1.25;
  }

  // look up at the bottom face of the base, where the engraving is
  focusBottom() {
    const r = this.result; if (!r) return;
    if (this.view !== 'assembled') this.setView('assembled');
    const b = r.bounds || { min: [-10, -10, 0], max: [10, 10, 20] };
    const c = new THREE.Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, 0);
    const dir = new THREE.Vector3(0, -0.32, -1).normalize();
    this.flyTo(c.clone().addScaledVector(dir, this.viewDistance() * 0.85), c);
  }

  // turn towards the hanging tab on the given side (top / right / bottom / left)
  focusSide(side) {
    const r = this.result; if (!r) return;
    const b = r.bounds || { min: [-10, -10, 0], max: [10, 10, 20] };
    const d = { top: [0, 1], right: [1, 0], bottom: [0, -1], left: [-1, 0] }[side] || [0, 1];
    const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
    const edge = new THREE.Vector3(
      d[0] > 0 ? b.max[0] : d[0] < 0 ? b.min[0] : cx,
      d[1] > 0 ? b.max[1] : d[1] < 0 ? b.min[1] : cy,
      2,
    );
    const target = edge.clone().addScaledVector(new THREE.Vector3(cx, cy, 2).sub(edge), 0.25);
    const dir = new THREE.Vector3(d[0] * 0.85, d[1] * 0.85 - 0.35, 0.75).normalize();
    this.flyTo(target.clone().addScaledVector(dir, this.viewDistance() * 0.62), target);
  }

  // presses one key (the next one in a strip, or the only cap of a clicker)
  press() {
    if (!this.keyGroups || !this.keyGroups.size) return false;
    const keys = [...this.keyGroups.keys()].sort((a, b) => a - b);
    const k = keys[this.nextKey % keys.length];
    this.nextKey++;
    this.keyGroups.get(k).userData.pressT = 0;
    return true;
  }

  tick() {
    const k = 0.18;
    this.capPos.lerp(this.capTarget, k);
    this.baseG.position.lerp(this.baseTarget, k);
    const down = 0.07, hold = 0.06, up = 0.14;
    for (const kg of this.keyGroups?.values() || []) {
      let o = 0;
      if (kg.userData.pressT >= 0) {
        kg.userData.pressT += 1 / 60;
        const t = kg.userData.pressT;
        if (t < down) o = t / down;
        else if (t < down + hold) o = 1;
        else if (t < down + hold + up) o = 1 - (t - down - hold) / up;
        else kg.userData.pressT = -1;
      }
      kg.position.z = this.view === 'plate' ? 0 : -3.6 * o;
    }
    if (this.fly) {
      const f = this.fly;
      const t = Math.min(1, (performance.now() - f.start) / f.ms);
      const k = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(f.p0, f.p1, k);
      this.controls.target.lerpVectors(f.t0, f.t1, k);
      if (t >= 1) this.fly = null;
    }
    this.capG.position.copy(this.capPos);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  snapshot() { return this.renderer.domElement.toDataURL('image/png'); }
}

// tiny synthesized mechanical click
let actx = null;
export function clickSound(up = false) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const len = 0.035;
    const buf = actx.createBuffer(1, Math.ceil(actx.sampleRate * len), actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (actx.sampleRate * 0.0045));
    const src = actx.createBufferSource(); src.buffer = buf;
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = up ? 3200 : 2400; bp.Q.value = 1.3;
    const g = actx.createGain(); g.gain.value = up ? 0.55 : 0.9;
    src.connect(bp).connect(g).connect(actx.destination);
    src.start(t);
  } catch { /* audio not available */ }
}
