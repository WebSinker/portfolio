// Target point clouds the particles morph between, one per page section.
// Each returns a Float32Array of count * 3 positions centred on the origin.

const TAU = Math.PI * 2;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hero: a dense core with a thin shell, like a planet with an atmosphere
export function core(count) {
  const out = new Float32Array(count * 3);
  const r = rng(1);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    const shell = r() < 0.18 ? 1.35 + r() * 0.25 : 1;
    const R = 2.4 * shell * (1 + (r() - 0.5) * 0.04);
    out.set([Math.cos(th) * rad * R, y * R, Math.sin(th) * rad * R], i * 3);
  }
  return out;
}

// About: a torus knot, a single line that keeps folding back on itself
export function knot(count) {
  const out = new Float32Array(count * 3);
  const r = rng(2);
  const p = 2, q = 3;
  for (let i = 0; i < count; i++) {
    const t = (i / count) * TAU;
    const cr = Math.cos(q * t) + 2.2;
    const cx = cr * Math.cos(p * t), cy = cr * Math.sin(p * t), cz = -Math.sin(q * t);
    // scatter around the curve to give it a tube
    const a = r() * TAU, tube = 0.28 * Math.sqrt(r());
    out.set([(cx + Math.cos(a) * tube) * 0.95, (cy + Math.sin(a) * tube) * 0.95, (cz + Math.cos(a + 1.3) * tube) * 0.95], i * 3);
  }
  return out;
}

// Experience: a double helix, read as code strands / a timeline
export function helix(count) {
  const out = new Float32Array(count * 3);
  const r = rng(3);
  const turns = 3.2, height = 7.5;
  for (let i = 0; i < count; i++) {
    const t = r();
    const strand = i % 2 ? Math.PI : 0;
    const ang = t * turns * TAU + strand;
    let x = Math.cos(ang) * 1.6, z = Math.sin(ang) * 1.6;
    const y = (t - 0.5) * height;
    if (r() < 0.16) {
      // rungs between the two strands
      const k = r() * 2 - 1;
      x = Math.cos(t * turns * TAU) * 1.6 * k;
      z = Math.sin(t * turns * TAU) * 1.6 * k;
    }
    out.set([x + (r() - 0.5) * 0.12, y, z + (r() - 0.5) * 0.12], i * 3);
  }
  return out;
}

// Projects: a lattice of cubes, things built from parts
export function lattice(count) {
  const out = new Float32Array(count * 3);
  const r = rng(4);
  const n = 4, gap = 1.35, size = 0.5;
  for (let i = 0; i < count; i++) {
    const cx = (Math.floor(r() * n) - (n - 1) / 2) * gap;
    const cy = (Math.floor(r() * n) - (n - 1) / 2) * gap;
    const cz = (Math.floor(r() * n) - (n - 1) / 2) * gap;
    // points on cube edges
    const axis = Math.floor(r() * 3);
    const e = [r() < 0.5 ? -size : size, r() < 0.5 ? -size : size, r() < 0.5 ? -size : size];
    e[axis] = (r() * 2 - 1) * size;
    out.set([cx + e[0], cy + e[1], cz + e[2]], i * 3);
  }
  return out;
}

// Skills: a rippling terrain, a wide field of tools
export function terrain(count) {
  const out = new Float32Array(count * 3);
  const side = Math.ceil(Math.sqrt(count));
  for (let i = 0; i < count; i++) {
    const gx = (i % side) / (side - 1) - 0.5;
    const gz = Math.floor(i / side) / (side - 1) - 0.5;
    const x = gx * 11, z = gz * 11;
    const y = Math.sin(x * 0.8) * 0.45 + Math.cos(z * 0.7) * 0.45 + Math.sin((x + z) * 0.5) * 0.3 - 0.6;
    out.set([x, y, z], i * 3);
  }
  return out;
}

// Awards: a crown of orbits
export function orbits(count) {
  const out = new Float32Array(count * 3);
  const r = rng(6);
  const rings = 5;
  for (let i = 0; i < count; i++) {
    const k = i % rings;
    const a = r() * TAU;
    const R = 1.2 + k * 0.55;
    const tilt = (k - 2) * 0.32;
    const x = Math.cos(a) * R;
    const z = Math.sin(a) * R;
    out.set([x, z * Math.sin(tilt) + (r() - 0.5) * 0.06, z * Math.cos(tilt)], i * 3);
  }
  return out;
}

// Contact: a spiral galaxy that opens outwards
export function galaxy(count) {
  const out = new Float32Array(count * 3);
  const r = rng(7);
  const arms = 3;
  for (let i = 0; i < count; i++) {
    const d = Math.pow(r(), 1.6) * 4.6;
    const arm = (i % arms) / arms * TAU;
    const spin = d * 1.15;
    const spread = (r() - 0.5) * (0.25 + d * 0.18);
    const a = arm + spin;
    out.set([Math.cos(a) * d + spread, (r() - 0.5) * 0.35 * (1 - d / 5), Math.sin(a) * d + spread], i * 3);
  }
  return out;
}

export const SHAPES = [core, knot, helix, lattice, terrain, orbits, galaxy];
