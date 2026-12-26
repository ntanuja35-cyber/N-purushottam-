import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Circle,
  Download,
  Eraser,
  Grid3X3,
  Highlighter,
  LineChart,
  Loader2,
  Minus,
  Pen,
  Redo2,
  Sparkles,
  Square,
  Trash2,
  Triangle,
  Type as TypeIcon,
  Undo2,
} from 'lucide-react';

type BoardTool =
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'text';

const PALETTE = ['#0f172a', '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#ffffff'];

// Safe recursive-descent math expression evaluator (supports x, +, -, *, /, ^, parentheses, sin, cos, tan, sqrt, abs, log, exp, pi, e) — NO eval()
function evaluateSafeMath(expr: string, xVal: number): number {
  const s = expr
    .toLowerCase()
    .replace(/^y\s*=\s*/, '')
    .replace(/\s+/g, '')
    .replace(/(\d)(x|\()/g, '$1*$2')
    .replace(/(x|\))(\d|\(|x)/g, '$1*$2');

  let pos = 0;

  const parseExpression = (): number => {
    let val = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const rhs = parsePower();
      val = op === '*' ? val * rhs : val / rhs;
    }
    return val;
  };

  const parsePower = (): number => {
    let base = parseUnary();
    if (pos < s.length && s[pos] === '^') {
      pos++;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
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
      const val = parseExpression();
      if (s[pos] === ')') pos++;
      return val;
    }
    if (s[pos] === 'x') {
      pos++;
      return xVal;
    }
    // Constants
    if (s.startsWith('pi', pos)) {
      pos += 2;
      return Math.PI;
    }
    // Functions
    const funcs: Array<[string, (n: number) => number]> = [
      ['sin', Math.sin],
      ['cos', Math.cos],
      ['tan', Math.tan],
      ['sqrt', Math.sqrt],
      ['abs', Math.abs],
      ['log', Math.log10],
      ['ln', Math.log],
      ['exp', Math.exp],
    ];
    for (const [name, fn] of funcs) {
      if (s.startsWith(name, pos)) {
        pos += name.length;
        if (s[pos] === '(') {
          pos++;
          const arg = parseExpression();
          if (s[pos] === ')') pos++;
          return fn(arg);
        }
        return fn(parseUnary());
      }
    }
    if (s[pos] === 'e') {
      pos++;
      return Math.E;
    }
    const start = pos;
    while (pos < s.length && ((s[pos] >= '0' && s[pos] <= '9') || s[pos] === '.')) {
      pos++;
    }
    if (start === pos) return NaN;
    return Number(s.slice(start, pos));
  };

  const result = parseExpression();
  return Number.isFinite(result) ? result : NaN;
}

interface AiInteractiveWhiteboardProps {
  subject: string;
  accentHex?: string;
  solving?: boolean;
  onSolveWithAi: (imageDataUrl: string, notePrompt: string) => void;
  onSaveBoardNote?: (title: string, summary: string) => void;
}

export function AiInteractiveWhiteboard({
  subject,
  accentHex = '#4338ca',
  solving = false,
  onSolveWithAi,
  onSaveBoardNote,
}: AiInteractiveWhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<BoardTool>('pen');
  const [color, setColor] = useState('#0f172a');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [showGrid, setShowGrid] = useState(true);
  const [equationInput, setEquationInput] = useState('y = x^2 - 2');
  const [textDraft, setTextDraft] = useState('');
  const [boardPrompt, setBoardPrompt] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const drawingRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncHistoryFlags = () => {
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
  };

  const pushSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const next = historyRef.current.slice(0, historyIdxRef.current + 1);
    next.push(img);
    if (next.length > 25) next.shift();
    historyRef.current = next;
    historyIdxRef.current = next.length - 1;
    syncHistoryFlags();
  }, []);

  const drawCleanCanvas = useCallback(
    (withAxes = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (showGrid || withAxes) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        const step = 32;
        for (let x = 0; x <= canvas.width; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, canvas.height);
          ctx.stroke();
        }
        for (let y = 0; y <= canvas.height; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }
      }

      if (withAxes) {
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(canvas.width, cy);
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, canvas.height);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '11px ui-monospace, monospace';
        const scale = 32;
        for (let n = -12; n <= 12; n++) {
          if (n === 0) continue;
          const px = cx + n * scale;
          if (px > 12 && px < canvas.width - 12) {
            ctx.fillText(String(n), px - 4, cy + 14);
          }
          const py = cy - n * scale;
          if (py > 12 && py < canvas.height - 12) {
            ctx.fillText(String(n), cx + 6, py + 4);
          }
        }
        ctx.fillText('x', canvas.width - 14, cy - 6);
        ctx.fillText('y', cx + 8, 14);
      }
    },
    [showGrid]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCleanCanvas(false);
    pushSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);

    if (tool === 'text') {
      const label = textDraft.trim();
      if (!label) {
        setStatusMsg('Type a label or equation in the Text box above, then click the board.');
        return;
      }
      ctx.fillStyle = color === '#ffffff' ? '#0f172a' : color;
      ctx.font = `600 ${Math.max(15, strokeWidth * 4 + 8)}px Inter, system-ui, sans-serif`;
      ctx.fillText(label, pt.x, pt.y);
      setStatusMsg(null);
      pushSnapshot();
      return;
    }

    drawingRef.current = true;
    startPtRef.current = pt;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    const st = startPtRef.current;

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      ctx.save();
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.globalAlpha = tool === 'highlighter' ? 0.3 : 1;
      ctx.lineWidth =
        tool === 'eraser'
          ? strokeWidth * 5
          : tool === 'highlighter'
          ? strokeWidth * 4
          : strokeWidth;
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
    }
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (tool === 'arrow') {
      const head = Math.max(10, strokeWidth * 3.5);
      const angle = Math.atan2(pt.y - st.y, pt.x - st.x);
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(pt.x - head * Math.cos(angle - Math.PI / 6), pt.y - head * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - head * Math.cos(angle + Math.PI / 6), pt.y - head * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    } else if (tool === 'rect') {
      ctx.strokeRect(st.x, st.y, pt.x - st.x, pt.y - st.y);
    } else if (tool === 'circle') {
      const rx = (pt.x - st.x) / 2;
      const ry = (pt.y - st.y) / 2;
      ctx.beginPath();
      ctx.ellipse(st.x + rx, st.y + ry, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tool === 'triangle') {
      ctx.beginPath();
      ctx.moveTo((st.x + pt.x) / 2, st.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(st.x, pt.y);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    snapshotRef.current = null;
    pushSnapshot();
  };

  const handleUndo = () => {
    if (historyIdxRef.current <= 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyIdxRef.current -= 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryFlags();
  };

  const handleRedo = () => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyIdxRef.current += 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryFlags();
  };

  const handlePlotEquation = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const eq = equationInput.trim();
    if (!eq) return;

    drawCleanCanvas(true);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const scale = 32;

    ctx.save();
    ctx.strokeStyle = color === '#ffffff' ? '#2563eb' : color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    let started = false;
    let plottedAny = false;

    for (let px = 0; px <= canvas.width; px += 2) {
      const x = (px - cx) / scale;
      const y = evaluateSafeMath(eq, x);
      if (!Number.isFinite(y) || Math.abs(y) > 40) {
        started = false;
        continue;
      }
      const py = cy - y * scale;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
      plottedAny = true;
    }
    ctx.stroke();

    if (plottedAny) {
      ctx.fillStyle = color === '#ffffff' ? '#2563eb' : color;
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.fillText(eq, 16, 26);
      setStatusMsg(`Plotted ${eq}`);
      pushSnapshot();
    } else {
      setStatusMsg('Could not plot that expression. Use x with +, -, *, /, ^, sin, cos, sqrt.');
    }
    ctx.restore();
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `studyflow-whiteboard-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setStatusMsg('Exported whiteboard as PNG.');
  };

  const handleSolveBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSolveWithAi(
      dataUrl,
      boardPrompt.trim() || `Analyze and solve the ${subject} work drawn on this whiteboard step by step.`
    );
  };

  const tools: Array<{ id: BoardTool; label: string; Icon: typeof Pen }> = [
    { id: 'pen', label: 'Pen', Icon: Pen },
    { id: 'highlighter', label: 'Highlight', Icon: Highlighter },
    { id: 'eraser', label: 'Eraser', Icon: Eraser },
    { id: 'line', label: 'Line', Icon: Minus },
    { id: 'arrow', label: 'Arrow', Icon: ArrowRight },
    { id: 'rect', label: 'Box', Icon: Square },
    { id: 'circle', label: 'Circle', Icon: Circle },
    { id: 'triangle', label: 'Triangle', Icon: Triangle },
    { id: 'text', label: 'Text', Icon: TypeIcon },
  ];

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {tools.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTool(id)}
              title={label}
              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-medium border transition-colors ${
                tool === id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                aria-label={`Color ${hex}`}
                className={`w-5 h-5 rounded-full border transition-transform ${
                  color === hex ? 'scale-125 ring-2 ring-indigo-500 border-white' : 'border-slate-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <input
            type="range"
            min={1}
            max={12}
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            aria-label="Stroke width"
            className="w-20 accent-indigo-600"
          />

          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowGrid((g) => !g);
              setTimeout(() => {
                drawCleanCanvas(false);
                pushSnapshot();
              }, 0);
            }}
            title="Toggle Grid"
            className={`p-1.5 rounded-lg border ${
              showGrid
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-slate-200 dark:border-slate-700 text-slate-600'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              drawCleanCanvas(false);
              pushSnapshot();
              setStatusMsg('Whiteboard cleared.');
            }}
            title="Clear Board"
            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Equation Graph Plotter & Text Annotation Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={equationInput}
            onChange={(e) => setEquationInput(e.target.value)}
            aria-label="Math equation to plot"
            className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handlePlotEquation}
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <LineChart className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Plot Graph</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            aria-label="Text annotation label"
            placeholder="Label to stamp on board..."
            className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => setTool('text')}
            className="px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            Click to Place
          </button>
        </div>
      </div>

      {/* Canvas Surface */}
      <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          width={920}
          height={440}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-[320px] sm:h-[380px] touch-none cursor-crosshair block"
        />
      </div>

      {/* Action Bar: Solve Drawing with AI / Export / Save Note */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={boardPrompt}
          onChange={(e) => setBoardPrompt(e.target.value)}
          placeholder="Optional note for AI (e.g. Solve for x or check my diagram)..."
          className="flex-1 min-w-[200px] h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          disabled={solving}
          onClick={handleSolveBoard}
          style={{ backgroundColor: accentHex }}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          {solving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>Solve Board with AI</span>
        </button>
        <button
          type="button"
          onClick={handleExportPng}
          className="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PNG</span>
        </button>
        {onSaveBoardNote && (
          <button
            type="button"
            onClick={() => {
              onSaveBoardNote(
                `${subject} Whiteboard Note`,
                `Saved interactive whiteboard session${equationInput ? ` | Equation: ${equationInput}` : ''}${boardPrompt ? ` | Question: ${boardPrompt}` : ''}.`
              );
              setStatusMsg('Saved note to your Study Notes.');
            }}
            className="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Note</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <p className="text-[11px] text-slate-600 dark:text-slate-400">{statusMsg}</p>
      )}
    </div>
  );
}
