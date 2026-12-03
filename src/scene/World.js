import * as THREE from 'three';
import { SHAPES } from './shapes.js';

// Where the particle form sits for each section, so it never covers the text.
// x/y: offset in world units, scale, tilt: extra x rotation, dim: overall alpha,
// colours: inner and outer tint.
const STAGES = [
  { x: 2.6, y: 0.1, scale: 1.0, tilt: 0.25, dim: 1.0, a: '#ff6a2b', b: '#8f9cff' }, // hero
  { x: -4.1, y: 0.0, scale: 0.6, tilt: 0.6, dim: 0.65, a: '#ffb36b', b: '#ff5a1f' }, // about
  { x: 3.2, y: 0.0, scale: 0.8, tilt: 0.1, dim: 0.85, a: '#8f9cff', b: '#4de0ff' }, // experience
  { x: 0.0, y: 0.0, scale: 1.1, tilt: 0.5, dim: 0.35, a: '#ff5a1f', b: '#8f9cff' }, // projects (behind cards)
  { x: 0.0, y: -1.2, scale: 1.0, tilt: 0.35, dim: 0.7, a: '#4de0ff', b: '#ff6a2b' }, // skills
  { x: -2.8, y: 0.2, scale: 0.95, tilt: 0.9, dim: 0.9, a: '#ffd36b', b: '#ff5a1f' }, // awards
  { x: 0.0, y: -2.6, scale: 1.15, tilt: 0.3, dim: 0.8, a: '#ff5a1f', b: '#8f9cff' }, // contact
];
const COLORS = STAGES.map((s) => ({ a: new THREE.Color(s.a), b: new THREE.Color(s.b) }));
const MOBILE_X = 0.25; // on phones keep the form near the centre

const vertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aRand;
  uniform float uMix, uTime, uSize, uPR;
  varying float vRand;
  varying float vDepth;

  // stagger: each particle starts its move at a slightly different moment
  float ease(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }

  void main() {
    float m = ease(clamp((uMix - aRand * 0.35) / 0.65, 0.0, 1.0));
    vec3 p = mix(aFrom, aTo, m);
    // particles swirl outwards mid-flight, then settle
    float flight = sin(m * 3.14159);
    p += normalize(p + 0.0001) * flight * (0.8 + aRand * 1.4);
    p += vec3(sin(uTime * 0.7 + aRand * 40.0), cos(uTime * 0.6 + aRand * 30.0), sin(uTime * 0.5 + aRand * 20.0)) * (0.025 + flight * 0.25);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (0.6 + aRand * 0.9) / -mv.z;
    vRand = aRand;
    vDepth = -mv.z;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColorA, uColorB;
  uniform float uDim;
  varying float vRand;
  varying float vDepth;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float glow = pow(1.0 - r * 2.0, 1.8);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.95, vRand));
    float fog = smoothstep(18.0, 6.0, vDepth);
    gl_FragColor = vec4(col, glow * fog * uDim * 0.9);
  }
`;

export class World {
  constructor(canvas, { reduced = false } = {}) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.small = window.innerWidth < 760;
    this.count = this.small ? 9000 : 20000;
    this.stage = 0;
    this.mouse = new THREE.Vector2();
    this.mouseEased = new THREE.Vector2();
    this.visible = true;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.small ? 1.5 : 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(0, 0, 11);

    this.shapes = SHAPES.map((fn) => fn(this.count));
    this.buildParticles();
    this.buildDust();

    this.clock = new THREE.Clock();
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  buildParticles() {
    const geo = new THREE.BufferGeometry();
    const rand = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) rand[i] = Math.random();
    this.from = new THREE.BufferAttribute(new Float32Array(this.shapes[0]), 3);
    this.to = new THREE.BufferAttribute(new Float32Array(this.shapes[1]), 3);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.shapes[0]), 3));
    geo.setAttribute('aFrom', this.from);
    geo.setAttribute('aTo', this.to);
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20); // positions move in the shader

    this.uniforms = {
      uMix: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: this.small ? 70 : 80 },
      uPR: { value: this.renderer.getPixelRatio() },
      uColorA: { value: new THREE.Color(STAGES[0].a) },
      uColorB: { value: new THREE.Color(STAGES[0].b) },
      uDim: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, uniforms: this.uniforms,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, mat);
    this.group = new THREE.Group();
    this.group.add(this.points);
    this.scene.add(this.group);
    this.pair = [0, 1];
  }

  // Faint background stars for depth
  buildDust() {
    const n = this.small ? 500 : 1200;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 30, -Math.random() * 25 - 2], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0x9aa3c7, size: 0.04, transparent: true, opacity: 0.5, depthWrite: false });
    this.dust = new THREE.Points(geo, mat);
    this.scene.add(this.dust);
  }

  // stage is a float: 2.4 means "in section 2, 40% of the way to section 3"
  setStage(s) { this.stage = Math.max(0, Math.min(STAGES.length - 1, s)); }
  setMouse(nx, ny) { this.mouse.set(nx * 2 - 1, -(ny * 2 - 1)); }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.small = w < 760;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // pull back on narrow screens so shapes still fit
    this.camera.position.z = w / h < 0.8 ? 15 : 11;
    this.camera.updateProjectionMatrix();
  }

  loop() {
    requestAnimationFrame(this.loop);
    if (!this.visible) return;
    const t = this.clock.getElapsedTime();
    const s = this.stage;
    const i = Math.min(Math.floor(s), STAGES.length - 2);
    const f = s - i;
    // hold the current shape for most of a section, morph near the end
    const mix = smoothstep(0.45, 1.0, f);

    if (this.pair[0] !== i) {
      this.from.array.set(this.shapes[i]);
      this.to.array.set(this.shapes[i + 1]);
      this.from.needsUpdate = this.to.needsUpdate = true;
      this.pair = [i, i + 1];
    }
    this.uniforms.uMix.value = mix;
    this.uniforms.uTime.value = this.reduced ? 0 : t;

    const A = STAGES[i], B = STAGES[i + 1];
    const k = smoothstep(0.2, 1.0, f);
    const xMul = this.small ? MOBILE_X : 1;
    const ease = 0.06;
    const g = this.group;
    g.position.x += (lerp(A.x, B.x, k) * xMul - g.position.x) * ease;
    g.position.y += (lerp(A.y, B.y, k) - g.position.y) * ease;
    const sc = lerp(A.scale, B.scale, k) * (this.small ? 0.85 : 1);
    g.scale.setScalar(g.scale.x + (sc - g.scale.x) * ease);

    this.mouseEased.lerp(this.mouse, 0.05);
    g.rotation.y = t * 0.08 + s * 0.9 + this.mouseEased.x * 0.35;
    g.rotation.x = lerp(A.tilt, B.tilt, k) + this.mouseEased.y * 0.2;

    this.uniforms.uColorA.value.lerpColors(COLORS[i].a, COLORS[i + 1].a, k);
    this.uniforms.uColorB.value.lerpColors(COLORS[i].b, COLORS[i + 1].b, k);
    this.uniforms.uDim.value = lerp(A.dim, B.dim, k);

    this.dust.rotation.y = t * 0.01;
    this.dust.position.y = s * 0.6;
    this.camera.position.x += (this.mouseEased.x * 0.4 - this.camera.position.x) * 0.05;
    this.camera.position.y += (this.mouseEased.y * 0.3 - this.camera.position.y) * 0.05;
    this.camera.lookAt(0, 0, 0);

    this.renderer.render(this.scene, this.camera);
  }
}

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
