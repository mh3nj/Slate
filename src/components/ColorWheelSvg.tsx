/**
 * Perceptual OKLCH color-wheel SVG plotting active generator role nodes,
 * harmony geometry lines (when rules are active), and avoided hue arcs.
 */

import { useMemo } from 'react';
import { COLOR_FAMILIES } from '../lib/generatorData';
import type { WheelNode } from '../lib/generatorEngine';
import { useI18n } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n/en';
import { oklchToHex } from '../lib/oklch';

const ROLE_LABEL_KEYS: Record<string, TranslationKey> = {
  canvas: 'gen.roleCanvas',
  surface: 'gen.roleSurface',
  text: 'gen.roleText',
  bubbleIn: 'gen.roleBubbleIn',
  bubbleOut: 'gen.roleBubbleOut',
  accent: 'gen.roleAccent',
  secondary: 'gen.roleSecondary',
};

interface ColorWheelSvgProps {
  nodes: WheelNode[];
  avoidColors: string[];
  showHarmonyLines: boolean;
  isWild: boolean;
  size?: number;
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function arcSector(cx: number, cy: number, rIn: number, rOut: number, startDeg: number, endDeg: number): string {
  const [x1, y1] = polar(cx, cy, rOut, startDeg);
  const [x2, y2] = polar(cx, cy, rOut, endDeg);
  const [x3, y3] = polar(cx, cy, rIn, endDeg);
  const [x4, y4] = polar(cx, cy, rIn, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut} ${rOut} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rIn} ${rIn} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

export function ColorWheelSvg({
  nodes,
  avoidColors,
  showHarmonyLines,
  isWild,
  size = 136,
}: ColorWheelSvgProps) {
  const { t } = useI18n();
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.45;
  const rInner = size * 0.31;
  const rPlotMax = size * 0.36;

  const wedges = useMemo(() => {
    const step = 10;
    const out: { d: string; fill: string; deg: number }[] = [];
    for (let deg = 0; deg < 360; deg += step) {
      out.push({
        deg,
        d: arcSector(cx, cy, rInner, rOuter, deg - 0.6, deg + step + 0.6),
        fill: oklchToHex(0.7, 0.165, deg + step / 2),
      });
    }
    return out;
  }, [cx, cy, rInner, rOuter]);

  const avoidedArcs = useMemo(() => {
    return avoidColors
      .map((id) => COLOR_FAMILIES.find((f) => f.id === id))
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .map((f) => arcSector(cx, cy, rInner - 1, rOuter + 1, f.hue - f.spread, f.hue + f.spread));
  }, [avoidColors, cx, cy, rInner, rOuter]);

  const plotted = nodes
    .filter((n) => n.role !== 'text' && n.role !== 'bubbleIn')
    .map((n) => {
      const normC = Math.min(1, n.chroma / 0.24);
      const r = n.role === 'accent' || n.role === 'secondary' ? Math.max(size * 0.14, normC * rPlotMax) : normC * (rPlotMax * 0.72);
      const [x, y] = polar(cx, cy, r, n.hue);
      const radius = n.role === 'accent' ? 6 : n.role === 'secondary' || n.role === 'bubbleOut' ? 4.8 : 3.6;
      return { ...n, x, y, radius };
    });

  const accentNode = plotted.find((p) => p.role === 'accent');

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={isWild ? t('wheel.ariaWild') : t('wheel.ariaHarmony')}
      className="shrink-0 select-none"
    >
      {/* Subtle neutral inner field */}
      <circle cx={cx} cy={cy} r={rInner} fill="var(--st-input)" />
      <circle cx={cx} cy={cy} r={rInner * 0.5} fill="none" stroke="var(--st-border)" strokeWidth="0.8" strokeDasharray="2 2" />

      {/* 36 OKLCH spectral wedges */}
      {wedges.map((w) => (
        <path key={w.deg} d={w.d} fill={w.fill} opacity={isWild ? 0.52 : 0.92} />
      ))}

      {/* Dimmed avoided hue sectors */}
      {avoidedArcs.map((d, i) => (
        <path key={i} d={d} fill="var(--st-bg)" opacity="0.72" />
      ))}

      {/* Outer hairline */}
      <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="var(--st-border)" strokeWidth="1" />

      {/* Harmony spokes */}
      {accentNode &&
        plotted
          .filter((p) => p.role !== 'accent')
          .map((p) => (
            <line
              key={p.role}
              x1={accentNode.x}
              y1={accentNode.y}
              x2={p.x}
              y2={p.y}
              stroke="var(--st-text)"
              strokeWidth={showHarmonyLines && !isWild ? '1.1' : '0.8'}
              strokeOpacity={showHarmonyLines && !isWild ? '0.45' : '0.22'}
              strokeDasharray={showHarmonyLines && !isWild ? undefined : '2.5 2.5'}
            />
          ))}

      {/* Role dots */}
      {plotted.map((p) => (
        <g key={p.role}>
          <circle cx={p.x} cy={p.y} r={p.radius} fill={p.hex} stroke="var(--st-bg)" strokeWidth="1.6">
            <title>{`${ROLE_LABEL_KEYS[p.role] ? t(ROLE_LABEL_KEYS[p.role]) : p.label} · ${p.hex}`}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}
