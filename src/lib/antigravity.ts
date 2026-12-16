/**
 * Pure math helpers for the interactive Antigravity cursor-reactive dot field.
 */

export interface DotParticle {
  /** Resting grid coordinate */
  ox: number;
  oy: number;
  /** Current offset from resting position */
  dx: number;
  dy: number;
  /** Current velocity */
  vx: number;
  vy: number;
  /** Visual energy 0..1 controlling radius swell, opacity, and accent blend */
  energy: number;
}

export interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

export interface PointerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface FieldConfig {
  spacing: number;
  influenceRadius: number;
  maxDisplacement: number;
  spring: number;
  damping: number;
}

export const DEFAULT_FIELD_CONFIG: FieldConfig = {
  spacing: 22,
  influenceRadius: 176,
  maxDisplacement: 18,
  spring: 0.082,
  damping: 0.77,
};

export function createDotGrid(width: number, height: number, spacing = DEFAULT_FIELD_CONFIG.spacing): DotParticle[] {
  if (width <= 0 || height <= 0 || spacing <= 2) return [];
  const cols = Math.floor(width / spacing) + 1;
  const rows = Math.floor(height / spacing) + 1;
  const offsetX = (width - (cols - 1) * spacing) * 0.5;
  const offsetY = (height - (rows - 1) * spacing) * 0.5;
  const dots: DotParticle[] = new Array(cols * rows);
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const oy = offsetY + r * spacing;
    for (let c = 0; c < cols; c++) {
      dots[idx++] = {
        ox: offsetX + c * spacing,
        oy,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        energy: 0,
      };
    }
  }
  return dots;
}

export function parseCssColorToRgb(raw: string, fallback: [number, number, number]): [number, number, number] {
  const s = (raw || '').trim();
  if (!s) return fallback;
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3) {
      return [
        parseInt(h[0] + h[0], 16),
        parseInt(h[1] + h[1], 16),
        parseInt(h[2] + h[2], 16),
      ];
    }
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  const rgbMatch = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i.exec(s);
  if (rgbMatch) {
    return [
      Math.max(0, Math.min(255, Math.round(Number(rgbMatch[1])))),
      Math.max(0, Math.min(255, Math.round(Number(rgbMatch[2])))),
      Math.max(0, Math.min(255, Math.round(Number(rgbMatch[3])))),
    ];
  }
  return fallback;
}

/**
 * Advance all dots by one normalized frame (`dt` = elapsedMs / 16.667, clamped <= 2.2).
 * Returns `true` if the field still has visible motion and should keep animating.
 */
export function stepDotField(
  dots: DotParticle[],
  pointer: PointerState,
  ripples: RippleWave[],
  dt: number,
  cfg: FieldConfig = DEFAULT_FIELD_CONFIG,
): boolean {
  const step = Math.max(0.25, Math.min(2.2, dt));
  const rMax = cfg.influenceRadius;
  const rMaxSq = rMax * rMax;
  const damp = Math.pow(cfg.damping, step);
  const k = cfg.spring * step;
  const energyLerp = Math.min(1, 0.16 * step);

  // Advance ripples and prune finished ones
  for (let i = ripples.length - 1; i >= 0; i--) {
    ripples[i].radius += 7.2 * step;
    ripples[i].strength *= Math.pow(0.94, step);
    if (ripples[i].radius > ripples[i].maxRadius || ripples[i].strength < 0.02) {
      ripples.splice(i, 1);
    }
  }

  const pointerSpeed = pointer.active ? Math.min(28, Math.hypot(pointer.vx, pointer.vy)) : 0;
  let maxDelta = ripples.length > 0 || pointerSpeed > 0.05 ? 1 : 0;

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    let targetDx = 0;
    let targetDy = 0;
    let targetEnergy = 0;

    if (pointer.active) {
      const rx = d.ox - pointer.x;
      const ry = d.oy - pointer.y;
      const distSq = rx * rx + ry * ry;
      if (distSq < rMaxSq && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const norm = dist / rMax; // 0 at cursor .. 1 at edge
        // Smooth bell/antigravity crest around norm ~ 0.34, gently parting right under the cursor
        const falloff = (1 - norm) * (1 - norm);
        const push = (cfg.maxDisplacement + pointerSpeed * 0.22) * Math.sin((1 - norm) * Math.PI * 0.85) * (0.45 + 0.55 * falloff);
        const inv = 1 / dist;
        const nx = rx * inv;
        const ny = ry * inv;
        // Subtle buoyancy swirl coupled with pointer velocity
        const swirl = (1 - norm) * 2.4;
        targetDx += nx * push - ny * swirl + pointer.vx * falloff * 0.18;
        targetDy += ny * push + nx * swirl + pointer.vy * falloff * 0.18;

        // Luminous halo strongest on the soft crest ring around the pointer
        const ring = Math.exp(-Math.pow((norm - 0.32) / 0.34, 2));
        targetEnergy = Math.min(1, ring * 0.92 + falloff * 0.22);
      }
    }

    for (let j = 0; j < ripples.length; j++) {
      const rp = ripples[j];
      const rx = d.ox - rp.x;
      const ry = d.oy - rp.y;
      const dist = Math.hypot(rx, ry);
      const band = 46;
      const delta = Math.abs(dist - rp.radius);
      if (delta < band && dist > 0.001) {
        const wave = Math.cos((delta / band) * Math.PI * 0.5) * rp.strength;
        const inv = 1 / dist;
        targetDx += rx * inv * wave * 12;
        targetDy += ry * inv * wave * 12;
        targetEnergy = Math.min(1, targetEnergy + wave * 0.78);
      }
    }

    d.vx = (d.vx + (targetDx - d.dx) * k) * damp;
    d.vy = (d.vy + (targetDy - d.dy) * k) * damp;
    d.dx += d.vx * step;
    d.dy += d.vy * step;
    d.energy += (targetEnergy - d.energy) * energyLerp;

    const delta =
      Math.abs(targetDx - d.dx) +
      Math.abs(targetDy - d.dy) +
      Math.abs(d.vx) +
      Math.abs(d.vy) +
      Math.abs(targetEnergy - d.energy) * 12;
    if (delta > maxDelta) maxDelta = delta;
  }

  // Decay pointer velocity so steady hover still glows calmly without lingering drift
  pointer.vx *= Math.pow(0.75, step);
  pointer.vy *= Math.pow(0.75, step);
  if (Math.abs(pointer.vx) < 0.02) pointer.vx = 0;
  if (Math.abs(pointer.vy) < 0.02) pointer.vy = 0;

  return maxDelta > 0.03;
}
