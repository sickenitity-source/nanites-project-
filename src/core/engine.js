import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";

const PALETTE = {
  cyan: 0x62eaff, blue: 0x5795ff, purple: 0xb58aff,
  green: 0x69ffc1, gold: 0xffd36b, rainbow: 0xffffff
};

export class SwarmEngine {
  constructor(host) {
    this.host = host;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050914);
    this.scene.fog = new THREE.FogExp2(0x050914, 0.018);
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 300);
    this.camera.position.set(7, 5, 9);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    host.appendChild(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0.3, 0);
    this.controls.minDistance = 4;
    this.controls.maxDistance = 24;
    this.scene.add(new THREE.HemisphereLight(0x9bdfff, 0x11172c, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(5, 8, 6); this.scene.add(key);
    const rim = new THREE.PointLight(0x36dfff, 35, 40);
    rim.position.set(-5, 2, -4); this.scene.add(rim);
    const violet = new THREE.PointLight(0x825cff, 18, 30);
    violet.position.set(4, -2, -5); this.scene.add(violet);
    this.clock = new THREE.Clock();
    this.swarm = null;
    this.form = null;
    this.paused = false;
    this.mode = "particles";
    this.color = "cyan";
    this.size = 1.5;
    this.count = 0;
    this.animate = this.animate.bind(this);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.makeEnvironment();
    this.resize();
    this.frame = requestAnimationFrame(this.animate);
  }

  makeEnvironment() {
    const grid = new THREE.GridHelper(30, 60, 0x1b7894, 0x15304a);
    grid.position.y = -2.8;
    grid.material.transparent = true;
    grid.material.opacity = 0.32;
    this.scene.add(grid);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.018, 8, 140),
      new THREE.MeshBasicMaterial({ color: 0x1b9dbd, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = -2.75; this.scene.add(ring);
    const count = 1200, p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 55, a = Math.random() * Math.PI * 2;
      const z = (Math.random() - 0.5) * 70;
      p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(a) * r; p[i * 3 + 2] = z;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    this.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8bbbd2, size: 0.045, transparent: true, opacity: 0.55 })));
    this.makeVaultVisual();
  }

  makeVaultVisual() {
    const group = new THREE.Group();
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(4.5, 3.2, 3.4)),
      new THREE.LineBasicMaterial({ color: 0x2dc8eb, transparent: true, opacity: 0.6 })
    );
    group.add(frame);
    const count = 1900, p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 4.2;
      p[i * 3 + 1] = (Math.random() - 0.5) * 2.9;
      p[i * 3 + 2] = (Math.random() - 0.5) * 3.1;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const tex = this.makeGlowTexture();
    const points = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, color: 0x50dfff, size: 0.085, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending }));
    group.add(points); this.vault = group; this.scene.add(group);
  }

  makeGlowTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(180,250,255,.95)");
    g.addColorStop(0.5, "rgba(55,210,255,.45)"); g.addColorStop(1, "rgba(20,130,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  makeMicrobotTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(23, 19, 2, 32, 32, 31);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.16, "rgba(220,250,255,1)");
    g.addColorStop(0.34, "rgba(105,205,225,0.98)");
    g.addColorStop(0.55, "rgba(35,105,130,0.96)");
    g.addColorStop(0.78, "rgba(8,28,48,0.92)");
    g.addColorStop(0.91, "rgba(80,225,255,0.9)");
    g.addColorStop(1, "rgba(10,35,55,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const glint = x.createRadialGradient(19, 16, 0, 19, 16, 10);
    glint.addColorStop(0, "rgba(255,255,255,0.95)");
    glint.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = glint; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  material() {
    const color = PALETTE[this.color] ?? PALETTE.cyan;
    return new THREE.MeshStandardMaterial({ color, metalness: 0.42, roughness: 0.28, emissive: color, emissiveIntensity: 0.12 });
  }

  mesh(geometry, group, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geometry, this.material());
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
    group.add(m); return m;
  }
  box(g, x, y, z, sx, sy, sz) { return this.mesh(new THREE.BoxGeometry(1, 1, 1), g, x, y, z, sx, sy, sz); }
  sphere(g, x, y, z, sx, sy, sz) { return this.mesh(new THREE.SphereGeometry(1, 24, 16), g, x, y, z, sx, sy, sz); }
  cylinder(g, x, y, z, rt, rb, h, rx = 0) { return this.mesh(new THREE.CylinderGeometry(rt, rb, h, 24), g, x, y, z, 1, 1, 1, rx); }
  torus(g, x, y, z, r, t, rx = 0) { return this.mesh(new THREE.TorusGeometry(r, t, 12, 48), g, x, y, z, 1, 1, 1, rx); }
  cone(g, x, y, z, r, h, rx = 0) { return this.mesh(new THREE.ConeGeometry(r, h, 24), g, x, y, z, 1, 1, 1, rx); }

  armorPart(group, geometry, x, y, z, sx, sy, sz, color, glow = false) {
    const material = new THREE.MeshStandardMaterial({
      color, metalness: 0.86, roughness: 0.23,
      emissive: glow ? color : 0x000000, emissiveIntensity: glow ? 1.35 : 0
    });
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z); part.scale.set(sx, sy, sz);
    part.castShadow = true; part.receiveShadow = true; group.add(part);
    return part;
  }

  buildIronManSuit(name) {
    const n = name.toLowerCase();
    let red = 0x9f1720, gold = 0xc99a45, dark = 0x202b36, silver = 0x9aa8b2;
    if (/\\bmark i\\b/.test(n)) { red = 0x665b4b; gold = 0x8c7858; dark = 0x30343a; }
    else if (/\\bmark ii\\b/.test(n)) { red = 0xb9c3ca; gold = 0xe0e4e7; dark = 0x4a5660; }
    else if (/\\bmark v\\b/.test(n)) { red = 0x9b1722; gold = 0xb9c2c9; dark = 0x252a31; }
    else if (n.includes("war machine")) { red = 0x3a4653; gold = 0x9da8b2; dark = 0x161d27; silver = 0xc5cbd0; }
    else if (n.includes("iron patriot")) { red = 0x183b70; gold = 0xb9c5d3; dark = 0x8e1d2c; silver = 0xd2d7dc; }
    else if (n.includes("rescue")) { red = 0x70418e; gold = 0xc9a4e5; dark = 0x30213f; }
    else if (n.includes("hulkbuster")) { red = 0x9d2528; gold = 0xe0a83d; dark = 0x3b2524; }
    else if (n.includes("mark xlvi")) { red = 0x741820; gold = 0x9a7b40; dark = 0x171b23; }
    else if (n.includes("mark lxxxv")) { red = 0x9c2026; gold = 0xd8b15a; dark = 0x22252d; }

    const g = new THREE.Group();
    const box = (x,y,z,sx,sy,sz,c) => this.armorPart(g,new THREE.BoxGeometry(1,1,1),x,y,z,sx,sy,sz,c);
    const orb = (x,y,z,sx,sy,sz,c) => this.armorPart(g,new THREE.SphereGeometry(1,24,16),x,y,z,sx,sy,sz,c);
    const cyl = (x,y,z,r,h,c,rx=0) => {
      const p=this.armorPart(g,new THREE.CylinderGeometry(r,r,h,20),x,y,z,1,1,1,c);
      p.rotation.x=rx; return p;
    };
    const bulky = n.includes("hulkbuster") ? 1.42 : n.includes("mark i") ? 1.12 : 1;
    // Torso, chest plates and glowing arc reactor.
    box(0,0.48,0,1.02*bulky,1.12,0.52*bulky,dark);
    orb(0,0.63,0.02,0.57*bulky,0.67,0.32*bulky,red);
    orb(0,0.63,0.31,0.18,0.18,0.055,0x8defff);
    const reactorRing=this.armorPart(g,new THREE.TorusGeometry(0.2,0.035,10,40),0,0.63,0.34,1,1,1,0xb7f8ff,true);
    reactorRing.rotation.x=0;
    box(0,1.13,0,0.72,0.2,0.43,gold);
    // Helmet with faceplate and eye slits.
    orb(0,1.62,0,0.39,0.48,0.36,red);
    box(0,1.57,0.315,0.48,0.31,0.09,gold);
    box(-0.13,1.68,0.37,0.13,0.035,0.025,0xbffaff);
    box(0.13,1.68,0.37,0.13,0.035,0.025,0xbffaff);
    // Shoulder caps, upper arms, forearms and palms.
    for (const side of [-1,1]) {
      orb(side*0.72,1.02,0,0.34*bulky,0.32,0.34*bulky,gold);
      box(side*0.83,0.55,0,0.3*bulky,0.62,0.34*bulky,red);
      orb(side*0.85,0.1,0.02,0.25*bulky,0.32,0.28*bulky,gold);
      box(side*0.86,-0.18,0.02,0.32*bulky,0.42,0.34*bulky,red);
      orb(side*0.86,-0.47,0.12,0.22,0.2,0.22,gold);
      // Leg armour and boots.
      box(side*0.3,-0.55,0,0.43*bulky,0.7,0.43*bulky,red);
      orb(side*0.3,-0.95,0.02,0.24*bulky,0.35,0.27*bulky,gold);
      box(side*0.3,-1.25,0.1,0.42*bulky,0.28,0.62*bulky,red);
      // Gold knee plates and small mechanical joints.
      orb(side*0.3,-0.82,0.25,0.18,0.16,0.08,gold);
      cyl(side*0.86,-0.02,0.02,0.12,0.22,dark,Math.PI/2);
    }
    // Back-mounted stabilizers and palm repulsors.
    box(0,0.62,-0.34,0.72,0.7,0.18,dark);
    for (const side of [-1,1]) {
      orb(side*0.86,-0.48,0.3,0.11,0.11,0.035,0x9df4ff);
      box(side*0.43,1.35,-0.05,0.12,0.38,0.28,gold);
    }
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    return g;
  }

  buildShape(name) {
    const g = new THREE.Group(), n = name.toLowerCase();
    if (/iron man|mark |hulkbuster|war machine|iron patriot|rescue armor/.test(n)) return this.buildIronManSuit(name);
    if (/car|truck|bus|train|vehicle/.test(n)) {
      this.box(g, 0, -0.05, 0, 3.3, 0.62, 1.35);
      this.box(g, -0.25, 0.48, 0, 1.65, 0.68, 1.08);
      for (const x of [-1.08, 1.08]) for (const z of [-0.72, 0.72]) {
        this.torus(g, x, -0.43, z, 0.31, 0.13, Math.PI / 2);
        this.cylinder(g, x, -0.43, z, 0.16, 0.16, 0.13, Math.PI / 2);
      }
      this.box(g, 1.65, 0.02, 0, 0.12, 0.2, 1.25);
    } else if (/rocket|airplane|plane|jet/.test(n)) {
      this.cylinder(g, 0, -0.1, 0, 0.38, 0.38, 2.5);
      this.cone(g, 0, 1.42, 0, 0.39, 0.72);
      this.box(g, 0, -0.05, 0, 2.2, 0.1, 0.36);
      this.box(g, 0, -0.48, 0, 0.68, 0.1, 1.6);
      for (const z of [-0.72, 0.72]) this.box(g, 0, -1.05, z, 0.48, 0.08, 0.45);
    } else if (/planet|moon|saturn|globe|sphere/.test(n)) {
      this.sphere(g, 0, 0, 0, 1.22, 1.22, 1.22);
      this.torus(g, 0, 0, 0, 1.78, 0.09, 0.52);
      this.torus(g, 0, 0, 0, 1.56, 0.035, 0.52);
    } else if (/rose|flower|sunflower|tulip|lotus/.test(n)) {
      this.cylinder(g, 0, -0.78, 0, 0.055, 0.075, 1.65);
      this.sphere(g, 0, -0.15, 0, 0.12, 0.1, 0.12);
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9;
        this.sphere(g, Math.cos(a) * 0.35, 0.15, Math.sin(a) * 0.35, 0.3, 0.16, 0.22);
      }
      this.sphere(g, 0, 0.22, 0, 0.22, 0.18, 0.22);
      const leaf = this.sphere(g, 0.28, -0.55, 0, 0.38, 0.09, 0.16); leaf.rotation.z = -0.4;
    } else if (/butterfly/.test(n)) {
      this.sphere(g, 0, 0, 0, 0.12, 0.85, 0.12);
      for (const side of [-1, 1]) {
        const upper = this.sphere(g, side * 0.66, 0.35, 0, 0.72, 0.55, 0.1); upper.rotation.z = side * -0.22;
        const lower = this.sphere(g, side * 0.55, -0.42, 0, 0.52, 0.38, 0.1); lower.rotation.z = side * 0.25;
      }
    } else if (/dragon/.test(n)) {
      this.sphere(g, 0, -0.1, 0, 1.0, 0.42, 0.45);
      this.sphere(g, 0.92, 0.25, 0, 0.38, 0.32, 0.34);
      this.cone(g, 1.15, 0.52, -0.2, 0.13, 0.55, -0.6);
      this.cone(g, 1.15, 0.52, 0.2, 0.13, 0.55, -0.6);
      for (const side of [-1, 1]) {
        const wing = this.mesh(new THREE.ConeGeometry(0.8, 1.65, 3), g, -0.1, 0.55, side * 0.7, 1, 1, 0.15, side * 0.25, 0, side * 0.2);
        wing.material = this.material();
        this.sphere(g, -0.45, -0.4, side * 0.28, 0.15, 0.55, 0.15);
      }
      this.cylinder(g, -1.0, -0.05, 0, 0.06, 0.16, 1.0, 0);
    } else if (/robot|android|golem/.test(n)) {
      this.box(g, 0, 0.25, 0, 0.95, 1.0, 0.62);
      this.box(g, 0, 1.05, 0, 0.72, 0.62, 0.62);
      this.box(g, 0, -0.5, 0, 0.62, 0.22, 0.45);
      for (const side of [-1, 1]) {
        this.box(g, side * 0.72, 0.25, 0, 0.24, 0.85, 0.28);
        this.box(g, side * 0.25, -1.0, 0, 0.28, 0.82, 0.34);
        this.sphere(g, side * 0.18, 1.1, 0.32, 0.075, 0.075, 0.045);
      }
    } else if (/tree|bonsai|cactus/.test(n)) {
      this.cylinder(g, 0, -0.65, 0, 0.17, 0.25, 1.5);
      this.sphere(g, 0, 0.42, 0, 0.72, 0.9, 0.72);
      this.sphere(g, -0.48, 0.0, 0, 0.52, 0.58, 0.52);
      this.sphere(g, 0.48, 0.0, 0, 0.52, 0.58, 0.52);
    } else if (/house|castle|tower|temple|building|palace/.test(n)) {
      this.box(g, 0, -0.3, 0, 2.0, 1.8, 1.8);
      this.cone(g, 0, 1.0, 0, 1.4, 1.0);
      for (const x of [-0.65, 0.65]) this.box(g, x, 0.35, 0.92, 0.25, 0.45, 0.08);
    } else if (/bird|eagle|owl|phoenix/.test(n)) {
      this.sphere(g, 0, 0, 0, 0.65, 0.38, 0.4);
      this.sphere(g, 0.58, 0.28, 0, 0.28, 0.28, 0.28);
      this.cone(g, 0.9, 0.2, 0, 0.13, 0.4, -Math.PI / 2);
      for (const side of [-1, 1]) this.mesh(new THREE.SphereGeometry(1, 20, 12), g, -0.15, 0.22, side * 0.58, 0.8, 0.12, 0.5, 0, 0, side * 0.12);
    } else if (/fish|shark|whale|dolphin/.test(n)) {
      this.sphere(g, 0, 0, 0, 1.1, 0.48, 0.42);
      this.cone(g, -1.25, 0, 0, 0.42, 0.75, -Math.PI / 2);
      this.cone(g, 0.2, 0.42, 0, 0.24, 0.65);
    } else if (/sword|staff|key|crown/.test(n)) {
      this.cylinder(g, 0, 0, 0, 0.07, 0.07, 1.9);
      this.sphere(g, 0, 1.0, 0, 0.22, 0.22, 0.22);
      this.box(g, 0, -0.22, 0, 0.72, 0.12, 0.14);
    } else if (/chair|table|desk/.test(n)) {
      this.box(g, 0, 0.2, 0, 1.7, 0.16, 1.3);
      for (const x of [-0.68, 0.68]) for (const z of [-0.48, 0.48]) this.box(g, x, -0.58, z, 0.12, 1.1, 0.12);
      if (n.includes("chair")) this.box(g, 0, 0.85, -0.55, 1.55, 1.0, 0.14);
    } else {
      this.sphere(g, 0, 0, 0, 0.95, 0.95, 0.95);
      this.torus(g, 0, 0, 0, 1.25, 0.08, 0.7);
      this.box(g, 0, 0, 0, 1.7, 0.16, 0.16);
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }

  surfaceTargets(group, count) {
    group.updateMatrixWorld(true);
    const meshes = [];
    group.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position) meshes.push(o); });
    if (!meshes.length) return new Float32Array(count * 3);
    const samplers = meshes.map(mesh => new MeshSurfaceSampler(mesh).build());
    const targets = new Float32Array(count * 3);
    const sampledColors = new Float32Array(count * 3);
    const point = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const index = Math.floor(Math.random() * samplers.length);
      const mesh = meshes[index];
      samplers[index].sample(point);
      mesh.localToWorld(point);
      group.worldToLocal(point);
      targets[i * 3] = point.x;
      targets[i * 3 + 1] = point.y;
      targets[i * 3 + 2] = point.z;
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const color = material?.color || new THREE.Color(PALETTE[this.color] ?? PALETTE.cyan);
      sampledColors[i * 3] = color.r;
      sampledColors[i * 3 + 1] = color.g;
      sampledColors[i * 3 + 2] = color.b;
    }
    return { targets, colors: sampledColors };
  }


  construct(name, requestedCount = 1800) {
    this.clearForm();
    const count = Math.max(1, Math.min(30000, Math.floor(requestedCount)));
    const form = this.buildShape(name);
    this.form = form;
    const sampled = this.surfaceTargets(form, count);
    const targets = sampled.targets;
    const starts = new Float32Array(count * 3), phases = new Float32Array(count);
    const colors = sampled.colors, positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, radius = 3.2 + Math.random() * 2.2;
      starts[i * 3] = Math.cos(angle) * radius;
      starts[i * 3 + 1] = (Math.random() - 0.5) * 5.4;
      starts[i * 3 + 2] = Math.sin(angle) * radius;
      phases[i] = Math.random() * Math.PI * 2;
      if (this.color === "rainbow") {
        const color = new THREE.Color().setHSL(i / count, 0.82, 0.68);
        colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
      }
      positions[i * 3] = starts[i * 3]; positions[i * 3 + 1] = starts[i * 3 + 1]; positions[i * 3 + 2] = starts[i * 3 + 2];
    }
    const botGeometry = new THREE.IcosahedronGeometry(1, 1);
    const botMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.88, roughness: 0.19, emissive: 0x073b50, emissiveIntensity: 0.32 });
    const bots = new THREE.InstancedMesh(botGeometry, botMaterial, count);
    bots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const coreGeometry = new THREE.SphereGeometry(1, 8, 6);
    const cores = new THREE.InstancedMesh(coreGeometry, new THREE.MeshBasicMaterial({ color: 0x9cf7ff }), count);
    cores.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.swarm = bots; this.cores = cores;
    this.targets = targets; this.starts = starts; this.positions = positions; this.phases = phases;
    this.count = count; this.currentName = name; this.progress = 0; this.paused = false; this.motionMode = "assemble";
    const dummy = new THREE.Object3D(), radius = 0.057 * this.size;
    for (let i = 0; i < count; i++) {
      bots.setColorAt(i, new THREE.Color(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]));
      dummy.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      dummy.rotation.set(phases[i], phases[i] * 0.7, phases[i] * 0.3);
      dummy.scale.setScalar(radius); dummy.updateMatrix(); bots.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(radius * 0.34); dummy.updateMatrix(); cores.setMatrixAt(i, dummy.matrix);
    }
    bots.instanceMatrix.needsUpdate = true; cores.instanceMatrix.needsUpdate = true;
    this.scene.add(bots, cores);
    form.visible = false; this.scene.add(form); this.vault.visible = false;
    return count;
  }

  clearForm() {
    if (this.swarm) { this.scene.remove(this.swarm); this.swarm.geometry.dispose(); this.swarm.material.dispose(); this.swarm = null; }
    if (this.cores) { this.scene.remove(this.cores); this.cores.geometry.dispose(); this.cores.material.dispose(); this.cores = null; }
    if (this.form) {
      this.scene.remove(this.form);
      this.form.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      this.form = null;
    }
    this.targets = this.starts = this.positions = this.phases = null;
    this.count = 0;
  }

  updateBotMatrices() {
    if (!this.swarm || !this.cores || !this.positions) return;
    const dummy = new THREE.Object3D(), radius = 0.057 * this.size;
    for (let i = 0; i < this.count; i++) {
      const k = i * 3, phase = this.phases[i];
      dummy.position.set(this.positions[k], this.positions[k + 1], this.positions[k + 2]);
      dummy.rotation.set(phase + this.progress, phase * 0.7 + this.progress * 0.6, phase * 0.3);
      dummy.scale.setScalar(radius); dummy.updateMatrix(); this.swarm.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(radius * 0.34); dummy.updateMatrix(); this.cores.setMatrixAt(i, dummy.matrix);
    }
    this.swarm.instanceMatrix.needsUpdate = true; this.cores.instanceMatrix.needsUpdate = true;
  }

  recall() {
    if (!this.swarm) { this.showVault(); return; }
    for (let i = 0; i < this.count; i++) {
      const angle = Math.random() * Math.PI * 2, radius = Math.random() * 2;
      this.targets[i * 3] = Math.cos(angle) * radius;
      this.targets[i * 3 + 1] = (Math.random() - 0.5) * 1.8;
      this.targets[i * 3 + 2] = Math.sin(angle) * radius * 0.75;
    }
    this.progress = 0; this.motionMode = "recall"; this.paused = false;
    if (this.form) this.form.visible = false;
  }

  disperse() { this.recall(); }

  setColor(color) { this.color = color; if (this.swarm) this.construct(this.currentName || "Object", this.count); }
  setSize(size) { this.size = Number(size); if (this.swarm) this.updateBotMatrices(); }
  setMode(mode) { this.mode = mode; if (this.form) { this.form.visible = mode !== "particles" && this.progress >= 1; this.form.traverse(o => { if (o.isMesh) o.material.wireframe = mode === "wireframe"; }); } if (this.swarm) { this.swarm.visible = mode !== "solid" && mode !== "wireframe"; if (this.cores) this.cores.visible = this.swarm.visible; } }
  pause() { this.paused = !this.paused; return this.paused; }

  resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h);
  }


  animate() {
    this.frame = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.paused && this.swarm && this.targets && this.positions) {
      this.progress = Math.min(1, this.progress + dt * (this.motionMode === "recall" ? 0.72 : 0.34));
      const eased = this.progress * this.progress * (3 - 2 * this.progress);
      for (let i = 0; i < this.count; i++) {
        const k = i * 3, lag = (i % 113) / 113 * (this.motionMode === "recall" ? 0.12 : 0.22);
        const p = THREE.MathUtils.clamp((eased - lag) / (1 - lag), 0, 1), phase = this.phases[i];
        const sx = this.motionMode === "recall" ? this.positions[k] : this.starts[k];
        const sy = this.motionMode === "recall" ? this.positions[k + 1] : this.starts[k + 1];
        const sz = this.motionMode === "recall" ? this.positions[k + 2] : this.starts[k + 2];
        const swirl = (1 - p) * (this.motionMode === "recall" ? 0.16 : 0.48), angle = phase + p * Math.PI * 2.2;
        this.positions[k] = sx + (this.targets[k] - sx) * p + Math.cos(angle) * swirl;
        this.positions[k + 1] = sy + (this.targets[k + 1] - sy) * p + Math.sin(angle * 1.7) * swirl;
        this.positions[k + 2] = sz + (this.targets[k + 2] - sz) * p + Math.sin(angle) * swirl;
      }
      this.updateBotMatrices();
      if (this.progress >= 1) {
        if (this.motionMode === "recall") {
          this.clearForm(); this.vault.visible = true; this.motionMode = "idle";
          if (typeof this.onRecallComplete === "function") this.onRecallComplete();
        } else {
          this.motionMode = "formed";
          if (this.form) this.form.visible = this.mode !== "particles";
          if (this.swarm) this.swarm.visible = this.mode === "particles";
          if (this.cores) this.cores.visible = this.mode === "particles";
        }
      }
      if (typeof this.onProgress === "function") this.onProgress(this.progress, this.motionMode);
    }
    if (this.vault?.visible) this.vault.rotation.y += dt * 0.06;
    this.controls.update(); this.renderer.render(this.scene, this.camera);
  }

  showVault() { this.clearForm(); this.vault.visible = true; this.motionMode = "idle"; if (typeof this.onRecallComplete === "function") this.onRecallComplete(); }
  dispose() { cancelAnimationFrame(this.frame); this.resizeObserver.disconnect(); this.controls.dispose(); this.renderer.dispose(); }
}