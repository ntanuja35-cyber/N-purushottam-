import { ChangeEvent, PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  ArrowRight,
  BookmarkPlus,
  Circle,
  Download,
  Eraser,
  FileDown,
  Grid3X3,
  Highlighter,
  ImagePlus,
  Layers,
  Loader2,
  Minus,
  Pen,
  Pencil,
  Redo2,
  Sparkles,
  Square,
  Trash2,
  Triangle,
  Type as TypeIcon,
  Undo2,
  X,
} from 'lucide-react';
import {
  AvatarDiagramId,
  AvatarLessonPlan,
  AvatarLessonStep,
} from '../services/avatarLessonService';

type DrawTool =
  | 'pen'
  | 'pencil'
  | 'highlighter'
  | 'eraser'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'text';

type BoardTheme = 'white' | 'dots' | 'ruled' | 'graph' | 'chalkboard';

const COLOR_SWATCHES = [
  '#0f172a',
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#9333ea',
  '#ea580c',
  '#0891b2',
  '#ca8a04',
  '#ec4899',
  '#f8fafc',
];

const DIAGRAM_CATALOG: Array<{ id: AvatarDiagramId; label: string; group: string }> = [
  { id: 'none', label: 'No Diagram', group: 'None' },
  { id: 'circuit', label: 'Electric Circuit', group: 'Physics' },
  { id: 'ray-optics', label: 'Convex Lens Optics', group: 'Physics' },
  { id: 'wave', label: 'Transverse Wave', group: 'Physics' },
  { id: 'projectile', label: 'Projectile Motion', group: 'Physics' },
  { id: 'triangle-pythagoras', label: 'Pythagoras Triangle', group: 'Maths' },
  { id: 'coordinate-graph', label: 'Function Graph', group: 'Maths' },
  { id: 'atom-bohr', label: 'Bohr Atom Model', group: 'Chemistry' },
  { id: 'chemical-reaction', label: 'Balanced Equation', group: 'Chemistry' },
  { id: 'plant-cell', label: 'Plant Cell', group: 'Biology' },
  { id: 'animal-cell', label: 'Animal Cell', group: 'Biology' },
  { id: 'heart', label: 'Human Heart', group: 'Biology' },
  { id: 'photosynthesis', label: 'Photosynthesis', group: 'Biology' },
  { id: 'water-cycle', label: 'Water Cycle', group: 'Social' },
  { id: 'timeline', label: 'History Timeline', group: 'Social' },
];

export interface ClarificationBoardNote {
  title: string;
  highlightText: string;
  lines: string[];
  diagram: AvatarDiagramId;
}

interface InteractiveWhiteboardCanvasProps {
  lesson: AvatarLessonPlan | null;
  activeStep: AvatarLessonStep | null;
  stepIndex: number;
  totalSteps: number;
  isSpeaking: boolean;
  clarificationNote: ClarificationBoardNote | null;
  onDismissClarification: () => void;
  solvingImage: boolean;
  onSolveUploadedImage: (imageDataUrl: string, customPrompt: string) => void;
  onSolveCurrentCanvas: (imageDataUrl: string) => void;
  onSaveBoardNote: (title: string, body: string) => void;
  onExportTracked?: () => void;
}

// Safe recursive-descent math expression evaluator (NO eval/Function)
function evalMathSafe(expr: string, xVal: number): number {
  const s = (expr || 'x^2')
    .toLowerCase()
    .replace(/^y\s*=\s*/, '')
    .replace(/\s+/g, '')
    .replace(/(\d)(x|\()/g, '$1*$2')
    .replace(/(x|\))(\d|\(|x)/g, '$1*$2');
  let pos = 0;

  const parseExpr = (): number => {
    let v = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const r = parseTerm();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };
  const parseTerm = (): number => {
    let v = parsePow();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const r = parsePow();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };
  const parsePow = (): number => {
    let b = parseUnary();
    if (pos < s.length && s[pos] === '^') {
      pos++;
      b = Math.pow(b, parsePow());
    }
    return b;
  };
  const parseUnary = (): number => {
    if (s[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    if (s[pos] === '+') {
      pos++;
      return parseUnary();
    }
    return parsePrimary();
  };
  const parsePrimary = (): number => {
    if (s[pos] === '(') {
      pos++;
      const v = parseExpr();
      if (s[pos] === ')') pos++;
      return v;
    }
    if (s[pos] === 'x') {
      pos++;
      return xVal;
    }
    if (s.startsWith('pi', pos)) {
      pos += 2;
      return Math.PI;
    }
    const fns: Array<[string, (n: number) => number]> = [
      ['sin', Math.sin],
      ['cos', Math.cos],
      ['tan', Math.tan],
      ['sqrt', Math.sqrt],
      ['abs', Math.abs],
      ['log', Math.log10],
      ['ln', Math.log],
    ];
    for (const [name, fn] of fns) {
      if (s.startsWith(name, pos)) {
        pos += name.length;
        if (s[pos] === '(') {
          pos++;
          const arg = parseExpr();
          if (s[pos] === ')') pos++;
          return fn(arg);
        }
        return fn(parseUnary());
      }
    }
    const start = pos;
    while (pos < s.length && ((s[pos] >= '0' && s[pos] <= '9') || s[pos] === '.')) pos++;
    return start === pos ? NaN : Number(s.slice(start, pos));
  };

  const out = parseExpr();
  return Number.isFinite(out) ? out : NaN;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawEducationalDiagram(
  ctx: CanvasRenderingContext2D,
  diagram: AvatarDiagramId,
  x: number,
  y: number,
  w: number,
  h: number,
  dark: boolean,
  labels: string[] = [],
  graphEq?: string,
  chemEq?: { reactants: string; products: string; condition?: string }
) {
  if (diagram === 'none') return;
  const fg = dark ? '#e2e8f0' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#475569';
  const cardBg = dark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(248, 250, 252, 0.94)';
  const cardBorder = dark ? 'rgba(56, 189, 248, 0.35)' : '#cbd5e1';

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = x + w / 2;
  const cy = y + h / 2 + 6;
  ctx.font = 'bold 12px system-ui, "Noto Sans Telugu", sans-serif';
  ctx.fillStyle = dark ? '#7dd3fc' : '#1d4ed8';
  const titleTag = DIAGRAM_CATALOG.find((d) => d.id === diagram)?.label || 'Diagram';
  ctx.fillText(`DIAGRAM · ${titleTag.toUpperCase()}`, x + 14, y + 22);

  ctx.strokeStyle = fg;
  ctx.fillStyle = fg;
  ctx.lineWidth = 2.2;

  if (diagram === 'circuit') {
    const bx = x + 48;
    const by = y + 66;
    const bw = w - 96;
    const bh = h - 106;
    ctx.strokeStyle = dark ? '#38bdf8' : '#0284c7';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    // Battery on left
    ctx.fillStyle = cardBg;
    ctx.fillRect(bx - 12, by + bh / 2 - 22, 24, 44);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx - 16, by + bh / 2 - 8);
    ctx.lineTo(bx + 16, by + bh / 2 - 8);
    ctx.stroke();
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + bh / 2 + 8);
    ctx.lineTo(bx + 9, by + bh / 2 + 8);
    ctx.stroke();

    // Resistor zig-zag on top
    const rx = cx - 44;
    ctx.fillStyle = cardBg;
    ctx.fillRect(rx, by - 14, 88, 28);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, by);
    for (let i = 0; i < 6; i++) {
      ctx.lineTo(rx + 8 + i * 13, by + (i % 2 === 0 ? -12 : 12));
    }
    ctx.lineTo(rx + 88, by);
    ctx.stroke();

    // Switch on bottom
    ctx.fillStyle = cardBg;
    ctx.fillRect(cx - 26, by + bh - 12, 52, 24);
    ctx.strokeStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(cx - 18, by + bh, 4, 0, Math.PI * 2);
    ctx.arc(cx + 18, by + bh, 4, 0, Math.PI * 2);
    ctx.moveTo(cx - 14, by + bh);
    ctx.lineTo(cx + 14, by + bh - 12);
    ctx.stroke();

    // Current arrows
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(bx + bw, by + bh / 2 + 8);
    ctx.lineTo(bx + bw - 7, by + bh / 2 - 6);
    ctx.lineTo(bx + bw + 7, by + bh / 2 - 6);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 12px system-ui, "Noto Sans Telugu", sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText(labels[0] || 'Battery (V)', bx - 32, by + bh / 2 + 36);
    ctx.fillText(labels[1] || 'Resistor (R)', cx - 36, by - 18);
    ctx.fillText(labels[2] || 'Current (I)', bx + bw - 34, by + bh / 2 - 14);
    ctx.fillText(labels[3] || 'Switch', cx - 22, by + bh + 22);
  } else if (diagram === 'triangle-pythagoras') {
    const ax = x + 65;
    const ay = y + h - 46;
    const bx = x + w - 70;
    const by = ay;
    const cxP = ax;
    const cyP = y + 58;

    ctx.fillStyle = dark ? 'rgba(99, 102, 241, 0.22)' : 'rgba(99, 102, 241, 0.12)';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(cxP, cyP);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Right angle square
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(ax, ay - 22, 22, 22);

    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText(labels[0] || 'a (Height)', ax - 48, (ay + cyP) / 2);
    ctx.fillText(labels[1] || 'b (Base)', (ax + bx) / 2 - 28, ay + 24);
    ctx.fillStyle = '#ec4899';
    ctx.fillText(labels[2] || 'c (Hypotenuse)', (bx + cxP) / 2 + 8, (by + cyP) / 2 - 8);
    ctx.fillStyle = dark ? '#fde68a' : '#b45309';
    ctx.fillText('a² + b² = c²', cx + 10, y + 66);
  } else if (diagram === 'coordinate-graph') {
    const pad = 42;
    const gx = x + pad;
    const gy = y + 40;
    const gw = w - pad * 2;
    const gh = h - 70;
    const ox = gx + gw / 2;
    const oy = gy + gh / 2;

    // Grid
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const px = gx + (gw * i) / 8;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px, gy + gh);
      ctx.stroke();
      const py = gy + (gh * i) / 8;
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx + gw, py);
      ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, oy);
    ctx.lineTo(gx + gw, oy);
    ctx.moveTo(ox, gy);
    ctx.lineTo(ox, gy + gh);
    ctx.stroke();

    // Plot curve
    const eq = graphEq || '0.35*x^2 - 2';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= gw; px += 2) {
      const xVal = ((px - gw / 2) / (gw / 2)) * 6;
      const yVal = evalMathSafe(eq, xVal);
      if (!Number.isFinite(yVal) || Math.abs(yVal) > 12) {
        started = false;
        continue;
      }
      const sy = oy - (yVal / 6) * (gh / 2);
      if (sy < gy || sy > gy + gh) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(gx + px, sy);
        started = true;
      } else {
        ctx.lineTo(gx + px, sy);
      }
    }
    ctx.stroke();
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillStyle = dark ? '#93c5fd' : '#1d4ed8';
    ctx.fillText(`y = ${eq}`, gx + 8, gy + 16);
    ctx.fillStyle = muted;
    ctx.fillText('x', gx + gw + 6, oy + 4);
    ctx.fillText('y', ox + 6, gy + 8);
  } else if (diagram === 'wave') {
    const startX = x + 32;
    const endX = x + w - 32;
    const amp = Math.min(54, h * 0.25);
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, cy);
    ctx.lineTo(endX, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let px = startX; px <= endX; px += 2) {
      const t = ((px - startX) / (endX - startX)) * Math.PI * 4;
      const py = cy - Math.sin(t) * amp;
      if (px === startX) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const crest1 = startX + (endX - startX) * 0.125;
    const crest2 = startX + (endX - startX) * 0.625;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crest1, cy - amp - 14);
    ctx.lineTo(crest2, cy - amp - 14);
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('λ (Wavelength)', (crest1 + crest2) / 2 - 42, cy - amp - 20);
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(crest1, cy);
    ctx.lineTo(crest1, cy - amp);
    ctx.strokeStyle = '#ec4899';
    ctx.stroke();
    ctx.fillText('Amplitude (A)', crest1 + 6, cy - amp / 2);
    ctx.fillStyle = muted;
    ctx.fillText('Crest', crest2 - 14, cy - amp + 16);
    ctx.fillText('Trough', startX + (endX - startX) * 0.34, cy + amp + 18);
  } else if (diagram === 'ray-optics') {
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 22, cy);
    ctx.lineTo(x + w - 22, cy);
    ctx.stroke();

    // Convex Lens
    ctx.fillStyle = dark ? 'rgba(56,189,248,0.28)' : 'rgba(56,189,248,0.25)';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 14, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const fDist = w * 0.21;
    // Focus points
    ctx.fillStyle = '#f59e0b';
    [cx - fDist, cx + fDist].forEach((fx, i) => {
      ctx.beginPath();
      ctx.arc(fx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(i === 0 ? 'F₁' : 'F₂', fx - 6, cy + 18);
    });

    // Object arrow
    const objX = cx - fDist * 1.65;
    const objTop = cy - 42;
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(objX, cy);
    ctx.lineTo(objX, objTop);
    ctx.stroke();

    // Rays
    const imgX = cx + fDist * 1.65;
    const imgBot = cy + 42;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(objX, objTop);
    ctx.lineTo(cx, objTop);
    ctx.lineTo(imgX, imgBot);
    ctx.moveTo(objX, objTop);
    ctx.lineTo(imgX, imgBot);
    ctx.stroke();

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(imgX, cy);
    ctx.lineTo(imgX, imgBot);
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('Object', objX - 16, objTop - 8);
    ctx.fillText('Inverted Image', imgX - 38, imgBot + 16);
    ctx.fillText('Convex Lens', cx - 34, cy - 68);
  } else if (diagram === 'projectile') {
    const gx = x + 38;
    const gy = y + h - 42;
    const gw = w - 76;
    ctx.strokeStyle = muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + gw, gy);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, y + 48);
    ctx.stroke();

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const t = i / 50;
      const px = gx + gw * t;
      const py = gy - Math.sin(t * Math.PI) * (h * 0.52);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('u (Initial Velocity)', gx + 8, gy - 46);
    ctx.fillText('H max', cx - 18, gy - h * 0.52 - 8);
    ctx.fillText('Range (R)', cx - 26, gy + 18);
  } else if (diagram === 'plant-cell' || diagram === 'animal-cell') {
    const isPlant = diagram === 'plant-cell';
    const rx = Math.min(118, w * 0.34);
    const ry = Math.min(72, h * 0.32);

    if (isPlant) {
      drawRoundedRect(ctx, cx - rx, cy - ry, rx * 2, ry * 2, 24);
      ctx.fillStyle = dark ? 'rgba(22,163,74,0.22)' : '#dcfce7';
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 5;
      ctx.stroke();
      // Large central vacuole
      ctx.fillStyle = dark ? 'rgba(56,189,248,0.32)' : '#bae6fd';
      ctx.beginPath();
      ctx.ellipse(cx + 18, cy + 6, rx * 0.44, ry * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      // Chloroplasts
      ctx.fillStyle = '#16a34a';
      [
        [cx - rx + 26, cy - 26],
        [cx - rx + 36, cy + 34],
        [cx + rx - 28, cy - 30],
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.ellipse(px, py, 14, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = dark ? 'rgba(244,114,182,0.18)' : '#fce7f3';
      ctx.fill();
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Nucleus
    ctx.fillStyle = '#7c3aed';
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 6, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ddd6fe';
    ctx.beginPath();
    ctx.arc(cx - 25, cy - 9, 7, 0, Math.PI * 2);
    ctx.fill();

    // Mitochondria
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.ellipse(cx + 38, cy - 32, 16, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 11px system-ui, "Noto Sans Telugu", sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText(isPlant ? 'Cell Wall' : 'Cell Membrane', x + 14, y + 48);
    ctx.fillText('Nucleus', cx - 50, cy - 32);
    ctx.fillText('Mitochondria', cx + 12, cy - 45);
    if (isPlant) {
      ctx.fillText('Vacuole', cx - 4, cy + 10);
      ctx.fillText('Chloroplast', x + 14, y + h - 18);
    } else {
      ctx.fillText('Cytoplasm', cx + 10, cy + 28);
    }
  } else if (diagram === 'heart') {
    ctx.fillStyle = dark ? 'rgba(225,29,72,0.28)' : '#ffe4e6';
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx - 26, cy - 10, 34, 48, -0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy - 10, 34, 48, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Divider (Septum)
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 52);
    ctx.lineTo(cx, cy + 38);
    ctx.moveTo(cx - 56, cy - 8);
    ctx.lineTo(cx + 56, cy - 8);
    ctx.stroke();

    // Blue & red vessels
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(cx - 32, cy - 76, 16, 26);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx + 12, cy - 80, 18, 30);

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText('Right Atrium', x + 16, cy - 22);
    ctx.fillText('Right Ventricle', x + 12, cy + 22);
    ctx.fillText('Left Atrium', cx + 62, cy - 22);
    ctx.fillText('Left Ventricle', cx + 62, cy + 22);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('Aorta', cx + 34, cy - 62);
    ctx.fillStyle = '#3b82f6';
    ctx.fillText('Vena Cava', cx - 90, cy - 62);
  } else if (diagram === 'photosynthesis') {
    // Sun
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x + 62, y + 66, 20, 0, Math.PI * 2);
    ctx.fill();
    // Leaf
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 66, 36, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 58, cy + 18);
    ctx.lineTo(cx + 58, cy + 6);
    ctx.stroke();

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText('Sunlight ↘', x + 52, y + 104);
    ctx.fillText('CO₂ →', x + 28, cy + 18);
    ctx.fillText('H₂O ↑ (Roots)', cx - 36, y + h - 14);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText('→ O₂ (Oxygen)', cx + 70, cy - 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('→ Glucose (C₆H₁₂O₆)', cx + 56, cy + 26);
  } else if (diagram === 'atom-bohr') {
    // Shells
    [34, 58, 80].forEach((r, idx) => {
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.5)' : '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      const count = idx === 0 ? 2 : idx === 1 ? 6 : 2;
      ctx.fillStyle = '#0ea5e9';
      for (let e = 0; e < count; e++) {
        const ang = (e / count) * Math.PI * 2 + idx * 0.5;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Nucleus
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('p⁺ n⁰', cx - 11, cy + 4);
    ctx.fillStyle = fg;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('K, L, M Electron Shells', x + 16, y + h - 14);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText('● e⁻ Electron', x + w - 96, y + 48);
  } else if (diagram === 'chemical-reaction') {
    const react = chemEq?.reactants || labels[0] || '2H₂ + O₂';
    const prod = chemEq?.products || labels[1] || '2H₂O';
    const cond = chemEq?.condition || labels[2] || 'Heat / Catalyst';

    drawRoundedRect(ctx, x + 22, cy - 30, w * 0.34, 58, 12);
    ctx.fillStyle = dark ? 'rgba(59,130,246,0.22)' : '#dbeafe';
    ctx.fill();
    ctx.strokeStyle = '#2563eb';
    ctx.stroke();

    drawRoundedRect(ctx, x + w - 22 - w * 0.34, cy - 30, w * 0.34, 58, 12);
    ctx.fillStyle = dark ? 'rgba(16,185,129,0.22)' : '#d1fae5';
    ctx.fill();
    ctx.strokeStyle = '#059669';
    ctx.stroke();

    // Arrow
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x + 28 + w * 0.34, cy);
    ctx.lineTo(x + w - 34 - w * 0.34, cy);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    const tipX = x + w - 26 - w * 0.34;
    ctx.beginPath();
    ctx.moveTo(tipX, cy);
    ctx.lineTo(tipX - 10, cy - 7);
    ctx.lineTo(tipX - 10, cy + 7);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = muted;
    ctx.fillText('REACTANTS', x + 36, cy - 36);
    ctx.fillText('PRODUCTS', x + w - 12 - w * 0.34, cy - 36);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(cond.slice(0, 18), cx - 44, cy - 12);

    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillStyle = fg;
    ctx.fillText(react.slice(0, 18), x + 34, cy + 6);
    ctx.fillText(prod.slice(0, 18), x + w - 10 - w * 0.34, cy + 6);
  } else if (diagram === 'water-cycle') {
    // Ocean
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x + 18, y + h - 42, w - 36, 26);
    // Sun
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x + 56, y + 64, 18, 0, Math.PI * 2);
    ctx.fill();
    // Cloud
    ctx.fillStyle = dark ? '#cbd5e1' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(cx + 30, y + 66, 20, 0, Math.PI * 2);
    ctx.arc(cx + 54, y + 62, 24, 0, Math.PI * 2);
    ctx.arc(cx + 78, y + 68, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText('↑ Evaporation', x + 44, cy + 20);
    ctx.fillText('Condensation', cx + 18, y + 40);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('↓ Precipitation (Rain)', cx + 10, cy + 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Collection / Ocean', cx - 46, y + h - 25);
  } else if (diagram === 'timeline') {
    const sy = cy + 6;
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 28, sy);
    ctx.lineTo(x + w - 28, sy);
    ctx.stroke();

    const pts = labels.length >= 2 ? labels.slice(0, 4) : ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4'];
    pts.forEach((lbl, i) => {
      const px = x + 46 + ((w - 92) * i) / Math.max(1, pts.length - 1);
      ctx.fillStyle = i % 2 === 0 ? '#3b82f6' : '#10b981';
      ctx.beginPath();
      ctx.arc(px, sy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = 'bold 11px system-ui, "Noto Sans Telugu", sans-serif';
      ctx.fillText(lbl.slice(0, 16), px - 28, i % 2 === 0 ? sy - 18 : sy + 26);
    });
  }

  ctx.restore();
}

export function InteractiveWhiteboardCanvas({
  lesson,
  activeStep,
  stepIndex,
  totalSteps,
  isSpeaking,
  clarificationNote,
  onDismissClarification,
  solvingImage,
  onSolveUploadedImage,
  onSolveCurrentCanvas,
  onSaveBoardNote,
  onExportTracked,
}: InteractiveWhiteboardCanvasProps) {
  const aiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState('#2563eb');
  const [strokeSize, setStrokeSize] = useState(3);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>('dots');
  const [manualDiagram, setManualDiagram] = useState<AvatarDiagramId | null>(null);
  const [showDiagramMenu, setShowDiagramMenu] = useState(false);

  // Text input overlay
  const [textModal, setTextModal] = useState<{ x: number; y: number; value: string } | null>(null);

  // Uploaded textbook image preview
  const [uploadedImg, setUploadedImg] = useState<string | null>(null);
  const [uploadPrompt, setUploadPrompt] = useState('');

  // Typewriter reveal counter for synchronized AI writing
  const [revealedCount, setRevealedCount] = useState(99);

  // Undo / Redo history for student drawing layer
  const historyRef = useRef<ImageData[]>([]);
  const historyIndexRef = useRef(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Active pointer stroke refs
  const drawingRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const snapshotBeforeShapeRef = useRef<ImageData | null>(null);

  const BOARD_W = 1120;
  const BOARD_H = 620;

  // Reset manual diagram override & run smooth synchronized writing reveal when step changes
  useEffect(() => {
    setManualDiagram(null);
    if (!activeStep) {
      setRevealedCount(0);
      return;
    }
    const total = activeStep.boardItems.length;
    setRevealedCount(1);
    if (total <= 1) return;
    let current = 1;
    const timer = window.setInterval(() => {
      current += 1;
      setRevealedCount(current);
      if (current >= total) {
        window.clearInterval(timer);
      }
    }, isSpeaking ? 900 : 320);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStep?.stepNumber, lesson?.id]);

  // Paint background + synchronized AI teaching layer
  const renderAiLayer = useCallback(() => {
    const canvas = aiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDarkBoard = boardTheme === 'chalkboard';
    ctx.clearRect(0, 0, BOARD_W, BOARD_H);

    // 1. Background fill
    if (isDarkBoard) {
      const grad = ctx.createLinearGradient(0, 0, BOARD_W, BOARD_H);
      grad.addColorStop(0, '#072421');
      grad.addColorStop(1, '#0c322e');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = '#ffffff';
    }
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    // 2. Grid pattern
    if (boardTheme === 'dots') {
      ctx.fillStyle = '#cbd5e1';
      for (let gx = 24; gx < BOARD_W; gx += 28) {
        for (let gy = 24; gy < BOARD_H; gy += 28) {
          ctx.fillRect(gx, gy, 1.8, 1.8);
        }
      }
    } else if (boardTheme === 'ruled') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let gy = 48; gy < BOARD_H; gy += 34) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(BOARD_W, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = '#fecaca';
      ctx.beginPath();
      ctx.moveTo(76, 0);
      ctx.lineTo(76, BOARD_H);
      ctx.stroke();
    } else if (boardTheme === 'graph') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < BOARD_W; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, BOARD_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < BOARD_H; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(BOARD_W, gy);
        ctx.stroke();
      }
    }

    // 3. Top Header Banner on Whiteboard
    const primaryInk = isDarkBoard ? '#f8fafc' : '#0f172a';
    const subtleInk = isDarkBoard ? '#94a3b8' : '#475569';
    const accent = isDarkBoard ? '#38bdf8' : '#4338ca';

    if (!activeStep) {
      ctx.fillStyle = subtleInk;
      ctx.font = 'bold 26px system-ui, "Noto Sans Telugu", sans-serif';
      ctx.fillText('AI Interactive Whiteboard Ready', 56, 120);
      ctx.font = '18px system-ui, "Noto Sans Telugu", sans-serif';
      ctx.fillText(
        'Enter any topic above, draw with pen/stylus, or upload a textbook question image.',
        56,
        162
      );
      if (manualDiagram && manualDiagram !== 'none') {
        drawEducationalDiagram(ctx, manualDiagram, 220, 210, 680, 320, isDarkBoard);
      }
      return;
    }

    // Subject & Step pill
    drawRoundedRect(ctx, 36, 26, 210, 30, 8);
    ctx.fillStyle = isDarkBoard ? 'rgba(56,189,248,0.18)' : '#eef2ff';
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(
      `${(lesson?.subject || 'LESSON').toUpperCase()}  ·  STEP ${stepIndex + 1} / ${Math.max(1, totalSteps)}`,
      48,
      46
    );

    // Step Title
    ctx.fillStyle = primaryInk;
    ctx.font = 'bold 30px system-ui, "Noto Sans Telugu", sans-serif';
    ctx.fillText(activeStep.title.slice(0, 56), 36, 94);

    // Underline accent
    ctx.fillStyle = isDarkBoard ? '#34d399' : '#4f46e5';
    ctx.fillRect(36, 108, 190, 4);

    // Determine diagram slot
    const effectiveDiagram =
      manualDiagram !== null
        ? manualDiagram
        : clarificationNote && clarificationNote.diagram !== 'none'
        ? clarificationNote.diagram
        : activeStep.diagram;
    const hasDiagram = effectiveDiagram && effectiveDiagram !== 'none';
    const textMaxW = hasDiagram ? BOARD_W * 0.52 : BOARD_W - 84;

    // 4. Synchronized Step-by-Step Board Items
    let cursorY = 148;
    const visibleItems = activeStep.boardItems.slice(0, revealedCount);

    for (const item of visibleItems) {
      if (cursorY > BOARD_H - 120) break;

      if (item.kind === 'formula' || item.kind === 'equation') {
        const lines = wrapTextLines(ctx, item.text, textMaxW - 44);
        const boxH = Math.max(48, lines.length * 28 + 20);
        drawRoundedRect(ctx, 36, cursorY - 26, textMaxW, boxH, 12);
        ctx.fillStyle = isDarkBoard ? 'rgba(251,191,36,0.14)' : '#fefce8';
        ctx.fill();
        ctx.strokeStyle = isDarkBoard ? '#fbbf24' : '#eab308';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = isDarkBoard ? '#fde68a' : '#854d0e';
        ctx.font = 'bold 21px ui-monospace, "Noto Sans Telugu", monospace';
        lines.forEach((ln, li) => {
          ctx.fillText(ln, 54, cursorY + 4 + li * 28);
        });
        cursorY += boxH + 14;
      } else if (item.kind === 'calculation') {
        const lines = wrapTextLines(ctx, item.text, textMaxW - 42);
        const boxH = Math.max(40, lines.length * 26 + 14);
        drawRoundedRect(ctx, 36, cursorY - 22, textMaxW, boxH, 10);
        ctx.fillStyle = isDarkBoard ? 'rgba(56,189,248,0.12)' : '#eff6ff';
        ctx.fill();
        ctx.fillStyle = isDarkBoard ? '#38bdf8' : '#2563eb';
        ctx.fillRect(36, cursorY - 22, 5, boxH);

        ctx.fillStyle = primaryInk;
        ctx.font = '600 18px ui-monospace, "Noto Sans Telugu", monospace';
        lines.forEach((ln, li) => {
          ctx.fillText(ln, 54, cursorY + 3 + li * 26);
        });
        cursorY += boxH + 12;
      } else if (item.kind === 'highlight') {
        const lines = wrapTextLines(ctx, item.text, textMaxW - 42);
        const boxH = Math.max(44, lines.length * 26 + 16);
        drawRoundedRect(ctx, 36, cursorY - 24, textMaxW, boxH, 10);
        ctx.fillStyle = isDarkBoard ? 'rgba(16,185,129,0.22)' : '#ecfdf5';
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = isDarkBoard ? '#6ee7b7' : '#065f46';
        ctx.font = 'bold 19px system-ui, "Noto Sans Telugu", sans-serif';
        lines.forEach((ln, li) => {
          ctx.fillText(`✓  ${ln}`, 52, cursorY + 3 + li * 26);
        });
        cursorY += boxH + 12;
      } else if (item.kind === 'heading') {
        ctx.fillStyle = accent;
        ctx.font = 'bold 21px system-ui, "Noto Sans Telugu", sans-serif';
        const lines = wrapTextLines(ctx, item.text, textMaxW);
        lines.forEach((ln, li) => {
          ctx.fillText(ln, 36, cursorY + li * 28);
        });
        cursorY += lines.length * 28 + 10;
      } else {
        ctx.fillStyle = primaryInk;
        ctx.font = '500 18px system-ui, "Noto Sans Telugu", sans-serif';
        const prefix = item.kind === 'note' ? '📌 ' : '•  ';
        const lines = wrapTextLines(ctx, `${prefix}${item.text}`, textMaxW - 10);
        lines.forEach((ln, li) => {
          ctx.fillText(ln, 40, cursorY + li * 26);
        });
        cursorY += lines.length * 26 + 10;
      }
    }

    // 5. Right-side Diagram Panel
    if (hasDiagram) {
      drawEducationalDiagram(
        ctx,
        effectiveDiagram,
        BOARD_W * 0.56 + 14,
        122,
        BOARD_W * 0.44 - 48,
        365,
        isDarkBoard,
        activeStep.diagramLabels || [],
        activeStep.graphEquation,
        activeStep.chemicalEquation
      );
    }

    // 6. Synchronized Live Highlight Banner at bottom
    if (activeStep.highlightText) {
      const barY = BOARD_H - 76;
      drawRoundedRect(ctx, 36, barY, BOARD_W - 72, 52, 12);
      ctx.fillStyle = isDarkBoard ? 'rgba(99,102,241,0.28)' : '#eef2ff';
      ctx.fill();
      ctx.strokeStyle = isSpeaking ? '#10b981' : isDarkBoard ? '#818cf8' : '#6366f1';
      ctx.lineWidth = isSpeaking ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = isDarkBoard ? '#c7d2fe' : '#312e81';
      ctx.font = 'bold 17px system-ui, "Noto Sans Telugu", sans-serif';
      ctx.fillText(`★  KEY POINT:  ${activeStep.highlightText.slice(0, 92)}`, 54, barY + 32);
    }
  }, [activeStep, boardTheme, clarificationNote, isSpeaking, lesson?.subject, manualDiagram, revealedCount, stepIndex, totalSteps]);

  useEffect(() => {
    renderAiLayer();
  }, [renderAiLayer]);

  // Initialize blank snapshot for undo stack
  const pushHistory = useCallback(() => {
    const dc = drawCanvasRef.current;
    if (!dc) return;
    const ctx = dc.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, BOARD_W, BOARD_H);
    const trimmed = historyRef.current.slice(0, historyIndexRef.current + 1);
    trimmed.push(snap);
    if (trimmed.length > 25) trimmed.shift();
    historyRef.current = trimmed;
    historyIndexRef.current = trimmed.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  useEffect(() => {
    pushHistory();
  }, [pushHistory]);

  const handleUndo = () => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx && historyRef.current[historyIndexRef.current]) {
      ctx.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
    }
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  };

  const handleRedo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx && historyRef.current[historyIndexRef.current]) {
      ctx.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
    }
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  };

  const handleClearDrawings = () => {
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, BOARD_W, BOARD_H);
    pushHistory();
  };

  const getBoardCoords = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getBoardCoords(e);
    if (tool === 'text') {
      setTextModal({ x: pt.x, y: pt.y, value: '' });
      return;
    }
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    startPtRef.current = pt;

    if (tool === 'pen' || tool === 'pencil' || tool === 'highlighter' || tool === 'eraser') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const pressureScale = e.pointerType === 'pen' && e.pressure > 0 ? 0.6 + e.pressure * 0.9 : 1;
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = strokeSize * 5;
      } else if (tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = color === '#0f172a' ? '#facc15' : color;
        ctx.lineWidth = Math.max(16, strokeSize * 5);
      } else if (tool === 'pencil') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.62;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, strokeSize * 0.8 * pressureScale);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeSize * pressureScale;
      }
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
      ctx.restore();
    } else {
      snapshotBeforeShapeRef.current = ctx.getImageData(0, 0, BOARD_W, BOARD_H);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getBoardCoords(e);

    if (tool === 'pen' || tool === 'pencil' || tool === 'highlighter' || tool === 'eraser') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = strokeSize * 5;
      } else if (tool === 'highlighter') {
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = color === '#0f172a' ? '#facc15' : color;
        ctx.lineWidth = Math.max(16, strokeSize * 5);
      } else if (tool === 'pencil') {
        ctx.globalAlpha = 0.58;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.4, strokeSize * 0.8);
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeSize;
      }
      ctx.beginPath();
      ctx.moveTo(startPtRef.current.x, startPtRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      startPtRef.current = pt;
    } else if (snapshotBeforeShapeRef.current) {
      ctx.putImageData(snapshotBeforeShapeRef.current, 0, 0);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = strokeSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const sx = startPtRef.current.x;
      const sy = startPtRef.current.y;

      if (tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      } else if (tool === 'arrow') {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        const angle = Math.atan2(pt.y - sy, pt.x - sx);
        const head = 14 + strokeSize;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - head * Math.cos(angle - Math.PI / 6), pt.y - head * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(pt.x - head * Math.cos(angle + Math.PI / 6), pt.y - head * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      } else if (tool === 'rect') {
        ctx.strokeRect(sx, sy, pt.x - sx, pt.y - sy);
      } else if (tool === 'circle') {
        const rx = Math.abs(pt.x - sx) / 2;
        const ry = Math.abs(pt.y - sy) / 2;
        ctx.beginPath();
        ctx.ellipse((sx + pt.x) / 2, (sy + pt.y) / 2, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tool === 'triangle') {
        ctx.beginPath();
        ctx.moveTo((sx + pt.x) / 2, sy);
        ctx.lineTo(pt.x, pt.y);
        ctx.lineTo(sx, pt.y);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    snapshotBeforeShapeRef.current = null;
    pushHistory();
  };

  const commitTextStamp = () => {
    if (!textModal || !textModal.value.trim()) {
      setTextModal(null);
      return;
    }
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = `bold ${Math.max(18, strokeSize * 5 + 10)}px system-ui, "Noto Sans Telugu", sans-serif`;
      ctx.fillText(textModal.value.trim(), textModal.x, textModal.y);
      ctx.restore();
      pushHistory();
    }
    setTextModal(null);
  };

  const buildCompositeDataUrl = (): string | null => {
    const aiC = aiCanvasRef.current;
    const drC = drawCanvasRef.current;
    if (!aiC || !drC) return null;
    const out = document.createElement('canvas');
    out.width = BOARD_W;
    out.height = BOARD_H;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(aiC, 0, 0);
    ctx.drawImage(drC, 0, 0);
    return out.toDataURL('image/png');
  };

  const handleExportPng = () => {
    const url = buildCompositeDataUrl();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(lesson?.lessonTitle || 'whiteboard-note').replace(/[^a-z0-9-_]+/gi, '_').slice(0, 40)}.png`;
    a.click();
    onExportTracked?.();
  };

  const handleExportPdf = () => {
    const url = buildCompositeDataUrl();
    if (!url) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    doc.addImage(url, 'PNG', 20, 20, pageW - 40, ((pageW - 40) * BOARD_H) / BOARD_W);

    if (lesson && lesson.steps.length > 0) {
      doc.addPage('a4', 'portrait');
      let y = 44;
      doc.setFontSize(16);
      doc.text(`${lesson.subject}: ${lesson.lessonTitle}`.slice(0, 75), 36, y);
      y += 24;
      doc.setFontSize(10);
      lesson.steps.forEach((st) => {
        if (y > pageH - 80) {
          doc.addPage('a4', 'portrait');
          y = 44;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(`Step ${st.stepNumber}: ${st.title}`.slice(0, 88), 36, y);
        y += 16;
        doc.setFont('helvetica', 'normal');
        st.boardItems.forEach((bi) => {
          const wrapped = doc.splitTextToSize(`- ${bi.text}`, 510);
          doc.text(wrapped, 46, y);
          y += wrapped.length * 13;
        });
        if (st.highlightText) {
          const hl = doc.splitTextToSize(`Key Point: ${st.highlightText}`, 510);
          doc.text(hl, 46, y);
          y += hl.length * 13 + 8;
        } else {
          y += 8;
        }
      });
    }
    doc.save(`${(lesson?.lessonTitle || 'studyflow-lesson').replace(/[^a-z0-9-_]+/gi, '_').slice(0, 40)}.pdf`);
    onExportTracked?.();
  };

  const handleImageFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImg(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveToStudyNotes = () => {
    if (!lesson) {
      onSaveBoardNote('Whiteboard Note', 'Saved interactive whiteboard session snapshot.');
      return;
    }
    const body = lesson.steps
      .map(
        (s) =>
          `### Step ${s.stepNumber}: ${s.title}\n${s.boardItems.map((b) => `- ${b.text}`).join('\n')}${
            s.highlightText ? `\nKey Point: ${s.highlightText}` : ''
          }`
      )
      .join('\n\n');
    onSaveBoardNote(`${lesson.lessonTitle} (Whiteboard)`, body);
  };

  const toolButtons: Array<{ id: DrawTool; icon: typeof Pen; label: string }> = [
    { id: 'pen', icon: Pen, label: 'Pen' },
    { id: 'pencil', icon: Pencil, label: 'Pencil' },
    { id: 'highlighter', icon: Highlighter, label: 'Highlighter' },
    { id: 'eraser', icon: Eraser, label: 'Eraser' },
    { id: 'line', icon: Minus, label: 'Line' },
    { id: 'arrow', icon: ArrowRight, label: 'Arrow' },
    { id: 'rect', icon: Square, label: 'Rectangle' },
    { id: 'circle', icon: Circle, label: 'Circle' },
    { id: 'triangle', icon: Triangle, label: 'Triangle' },
    { id: 'text', icon: TypeIcon, label: 'Text (EN/తెలుగు)' },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col">
      {/* Top Drawing & Action Toolbar */}
      <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {toolButtons.map((tb) => {
            const Icon = tb.icon;
            const active = tool === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTool(tb.id)}
                title={tb.label}
                aria-label={tb.label}
                className={`p-1.5 rounded-lg border text-xs transition-colors ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}

          <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Diagram Stamp Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDiagramMenu((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold"
              title="Insert labelled subject diagram"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">Diagrams</span>
            </button>
            {showDiagramMenu && (
              <div className="absolute left-0 top-full mt-1 z-30 w-56 max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1.5 space-y-0.5">
                {DIAGRAM_CATALOG.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setManualDiagram(d.id);
                      setShowDiagramMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-indigo-50 dark:hover:bg-indigo-950/60 flex items-center justify-between text-slate-700 dark:text-slate-200"
                  >
                    <span className="font-medium">{d.label}</span>
                    <span className="text-[10px] text-slate-400">{d.group}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Board Theme Toggle */}
          <button
            type="button"
            onClick={() => {
              const order: BoardTheme[] = ['dots', 'white', 'ruled', 'graph', 'chalkboard'];
              const next = order[(order.indexOf(boardTheme) + 1) % order.length];
              setBoardTheme(next);
              if (next === 'chalkboard' && color === '#0f172a') setColor('#f8fafc');
              if (next !== 'chalkboard' && color === '#f8fafc') setColor('#0f172a');
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold capitalize"
            title="Switch board background"
          >
            <Grid3X3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden md:inline">{boardTheme}</span>
          </button>
        </div>

        {/* History + Upload + Export Actions */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClearDrawings}
            title="Clear my ink drawings"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-[11px] font-semibold"
            title="Upload question or textbook photo for AI to solve on whiteboard"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload Q</span>
          </button>

          <button
            type="button"
            disabled={solvingImage}
            onClick={() => {
              const url = buildCompositeDataUrl();
              if (url) onSolveCurrentCanvas(url);
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold disabled:opacity-50"
            title="Ask AI Avatar to read and solve what you wrote on the whiteboard"
          >
            {solvingImage ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span className="hidden md:inline">Solve Ink</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToStudyNotes}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Save lesson to StudyFlow Notes"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Export whiteboard as PNG image"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold"
            title="Export complete lesson + whiteboard as PDF"
          >
            <FileDown className="w-3.5 h-3.5 text-rose-500" />
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      {/* Second Compact Row: Colours + Stroke Size */}
      <div className="px-3 py-1.5 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {COLOR_SWATCHES.map((sw) => (
            <button
              key={sw}
              type="button"
              onClick={() => setColor(sw)}
              aria-label={`Color ${sw}`}
              className={`w-5 h-5 rounded-full border transition-transform ${
                color === sw
                  ? 'scale-115 ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900 border-white'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
              style={{ backgroundColor: sw }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Size {strokeSize}px</span>
          <input
            type="range"
            min={1}
            max={12}
            value={strokeSize}
            onChange={(e) => setStrokeSize(Number(e.target.value))}
            className="w-20 accent-indigo-600"
          />
          <span className="hidden sm:inline text-[10px] text-slate-400">
            Touch · Mouse · Stylus
          </span>
        </div>
      </div>

      {/* Uploaded Question Image Solve Drawer */}
      {uploadedImg && (
        <div className="px-3 py-2.5 bg-indigo-50 dark:bg-indigo-950/40 border-b border-indigo-200 dark:border-indigo-800 flex flex-col sm:flex-row items-center gap-3">
          <img
            src={uploadedImg}
            alt="Uploaded question preview"
            className="w-20 h-16 object-cover rounded-lg border border-indigo-200 dark:border-indigo-700 shrink-0"
          />
          <div className="flex-1 w-full flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={uploadPrompt}
              onChange={(e) => setUploadPrompt(e.target.value)}
              placeholder="Optional hint (e.g., Solve question #2 step by step in Telugu)"
              className="flex-1 h-9 px-3 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={solvingImage}
                onClick={() => {
                  const data = uploadedImg;
                  const p = uploadPrompt.trim();
                  setUploadedImg(null);
                  setUploadPrompt('');
                  onSolveUploadedImage(data, p);
                }}
                className="h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Solve on Board</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadedImg(null)}
                className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dual-Layer Responsive Canvas */}
      <div className="relative w-full aspect-[1120/620] bg-white dark:bg-slate-950 select-none overflow-hidden">
        <canvas
          ref={aiCanvasRef}
          width={BOARD_W}
          height={BOARD_H}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
        <canvas
          ref={drawCanvasRef}
          width={BOARD_W}
          height={BOARD_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
        />

        {/* Floating Live Clarification Sticky Note when student interrupts with a question */}
        {clarificationNote && (
          <div className="absolute top-3 right-3 z-20 max-w-xs sm:max-w-sm rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-slate-900 shadow-xl p-3 text-xs space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold text-amber-900 dark:text-amber-300">
                💡 {clarificationNote.title}
              </p>
              <button
                type="button"
                onClick={onDismissClarification}
                className="text-amber-700 dark:text-amber-400 hover:opacity-75"
                aria-label="Close clarification note"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <ul className="space-y-1 text-slate-800 dark:text-slate-200">
              {clarificationNote.lines.map((ln, idx) => (
                <li key={idx} className="leading-snug">
                  • {ln}
                </li>
              ))}
            </ul>
            {clarificationNote.highlightText && (
              <p className="pt-1 border-t border-amber-200 dark:border-amber-800 font-semibold text-emerald-700 dark:text-emerald-300">
                ★ {clarificationNote.highlightText}
              </p>
            )}
          </div>
        )}

        {/* Inline Text Stamp Prompt (supports English & Telugu) */}
        {textModal && (
          <div
            className="absolute z-30 p-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-400 shadow-xl flex items-center gap-1.5"
            style={{
              left: `${Math.min(72, Math.max(4, (textModal.x / BOARD_W) * 100))}%`,
              top: `${Math.min(82, Math.max(6, (textModal.y / BOARD_H) * 100))}%`,
            }}
          >
            <input
              type="text"
              autoFocus
              value={textModal.value}
              onChange={(e) => setTextModal({ ...textModal, value: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTextStamp();
                if (e.key === 'Escape') setTextModal(null);
              }}
              placeholder="Type English or తెలుగు..."
              className="w-44 h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={commitTextStamp}
              className="h-8 px-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setTextModal(null)}
              className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
