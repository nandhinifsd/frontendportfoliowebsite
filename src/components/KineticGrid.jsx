
import { useEffect, useRef, useCallback } from "react";
import "./KineticGrid.css";

// Grid configuration
const CELL_SIZE = 55;
const INFLUENCE_RADIUS = 260;
const MAX_WARP = 24;
const DOT_SPACING = 28;
const LERP_SPEED = 0.08;

const LINE_BASE = {
  r: 91,
  g: 98,
  b: 112,
  a: 0.13,
};

const NODE_BASE_RADIUS = 1.8;
const NODE_ACTIVE_RADIUS = 3.2;

// Helper functions
function lerpN(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(base, active, t) {
  const r = Math.round(lerpN(base.r, active.r, t));
  const g = Math.round(lerpN(base.g, active.g, t));
  const b = Math.round(lerpN(base.b, active.b, t));
  const a = lerpN(base.a, active.a, t);

  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

export default function KineticGrid({
  children,
  className = "",
  globalColor = "default",
}) {
  const canvasRef = useRef(null);

  const mouseRef = useRef({ x: -9999, y: -9999 });
  const targetMouseRef = useRef({ x: -9999, y: -9999 });
  const ripplesRef = useRef([]);
  const rafRef = useRef(0);
  const sizeRef = useRef({ w: 0, h: 0 });

  // Calculate the movement of grid points
  const getWarpedPoint = useCallback(
    (gx, gy, col, row, mouse, ripples, cols, rows) => {
      const edgeMargin = 1.5;

      const colPin = Math.min(
        col / edgeMargin,
        (cols - 1 - col) / edgeMargin,
        1
      );

      const rowPin = Math.min(
        row / edgeMargin,
        (rows - 1 - row) / edgeMargin,
        1
      );

      const pinFactor = colPin * colPin * rowPin * rowPin;

      const dx = gx - mouse.x;
      const dy = gy - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const proximity =
        Math.max(0, 1 - dist / INFLUENCE_RADIUS) * pinFactor;

      // Ripple displacement
      let rx = 0;
      let ry = 0;

      for (const ripple of ripples) {
        const rdx = gx - ripple.x;
        const rdy = gy - ripple.y;
        const rdist = Math.sqrt(rdx * rdx + rdy * rdy);

        const waveWidth = 55;
        const diff = rdist - ripple.radius;

        if (Math.abs(diff) < waveWidth) {
          const strength =
            (1 - Math.abs(diff) / waveWidth) *
            ripple.opacity *
            18 *
            pinFactor;

          const angle = Math.atan2(rdy, rdx);
          const sign = diff < 0 ? -1 : 1;

          rx += Math.cos(angle) * strength * sign * -1;
          ry += Math.sin(angle) * strength * sign * -1;
        }
      }

      // Mouse movement
      if (
        dist < INFLUENCE_RADIUS &&
        dist > 0 &&
        pinFactor > 0
      ) {
        const t = dist / INFLUENCE_RADIUS;

        const eased =
          t < 0.01
            ? 0
            : (1 - t) * (1 - t) * Math.min(1, dist / 60);

        const warpAmt = eased * MAX_WARP * pinFactor;
        const angle = Math.atan2(dy, dx);

        return {
          pt: {
            x: gx - Math.cos(angle) * warpAmt + rx,
            y: gy - Math.sin(angle) * warpAmt + ry,
          },
          proximity,
        };
      }

      return {
        pt: {
          x: gx + rx,
          y: gy + ry,
        },
        proximity,
      };
    },
    []
  );

  // Draw the animated grid
  const draw = useCallback(
    (now) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { w: W, h: H } = sizeRef.current;
      const mouse = mouseRef.current;
      const ripples = ripplesRef.current;

      const themes = {
        default: {
          bg: "#fbf7f0",
          lineActive: {
            r: 184,
            g: 134,
            b: 43,
            a: 0.85,
          },
          nodeActive: {
            r: 154,
            g: 59,
            b: 46,
            a: 1,
          },
          glow: "184,134,43",
          ripple: "154,59,46",
        },

        monochrome: {
          bg: "#000000",
          lineActive: {
            r: 255,
            g: 255,
            b: 255,
            a: 0.9,
          },
          nodeActive: {
            r: 255,
            g: 255,
            b: 255,
            a: 1,
          },
          glow: "255,255,255",
          ripple: "255,255,255",
        },
      };

      const theme = themes[globalColor] || themes.default;

      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, W, H);

      // Background dots
      ctx.fillStyle =
        globalColor === "monochrome"
          ? "rgba(255,255,255,0.05)"
          : "rgba(154,59,46,0.07)";

      for (let x = DOT_SPACING / 2; x < W; x += DOT_SPACING) {
        for (let y = DOT_SPACING / 2; y < H; y += DOT_SPACING) {
          ctx.beginPath();
          ctx.arc(x, y, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Update ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];

        const age = (now - ripple.born) / 1000;

        ripple.radius = Math.max(0, age * 400);
        ripple.opacity = Math.max(0, 1 - age * 1.2);

        if (ripple.opacity <= 0) {
          ripples.splice(i, 1);
        }
      }

      // Build grid
      const cols = Math.max(2, Math.ceil(W / CELL_SIZE)) + 1;
      const rows = Math.max(2, Math.ceil(H / CELL_SIZE)) + 1;

      const cellW = W / (cols - 1);
      const cellH = H / (rows - 1);

      const pts = [];
      const prox = [];

      for (let row = 0; row < rows; row++) {
        pts[row] = [];
        prox[row] = [];

        for (let col = 0; col < cols; col++) {
          const { pt, proximity } = getWarpedPoint(
            col * cellW,
            row * cellH,
            col,
            row,
            mouse,
            ripples,
            cols,
            rows
          );

          pts[row][col] = pt;
          prox[row][col] = proximity;
        }
      }

      // Draw grid lines
      const drawSeg = (p1, p2, pr1, pr2) => {
        const avg = (pr1 + pr2) / 2;
        const t = avg * avg * (3 - 2 * avg);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);

        ctx.strokeStyle = lerpColor(
          LINE_BASE,
          theme.lineActive,
          t
        );

        ctx.lineWidth = lerpN(0.8, 1.5, t);
        ctx.stroke();
      };

      ctx.lineCap = "butt";

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols - 1; col++) {
          drawSeg(
            pts[row][col],
            pts[row][col + 1],
            prox[row][col],
            prox[row][col + 1]
          );
        }
      }

      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows - 1; row++) {
          drawSeg(
            pts[row][col],
            pts[row + 1][col],
            prox[row][col],
            prox[row + 1][col]
          );
        }
      }

      // Draw intersection nodes
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const p = pts[row][col];
          const pr = prox[row][col];

          const t = pr * pr * (3 - 2 * pr);

          const radius = lerpN(
            NODE_BASE_RADIUS,
            NODE_ACTIVE_RADIUS,
            t
          );

          // Outer glow
          if (t > 0.3) {
            const glowR = radius + lerpN(0, 6, (t - 0.3) / 0.7);

            const grd = ctx.createRadialGradient(
              p.x,
              p.y,
              radius * 0.5,
              p.x,
              p.y,
              glowR
            );

            grd.addColorStop(
              0,
              `rgba(${theme.glow},${(t * 0.3).toFixed(3)})`
            );

            grd.addColorStop(1, `rgba(${theme.glow},0)`);

            ctx.beginPath();
            ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
            ctx.fillStyle = grd;
            ctx.fill();
          }

          // Node fill
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);

          ctx.fillStyle = lerpColor(
            { r: 91, g: 98, b: 112, a: 0.2 },
            theme.nodeActive,
            t
          );

          ctx.fill();
        }
      }

      // Draw ripple rings
      for (const ripple of ripples) {
        ctx.beginPath();
        ctx.arc(
          ripple.x,
          ripple.y,
          Math.max(0, ripple.radius),
          0,
          Math.PI * 2
        );

        ctx.strokeStyle = `rgba(${theme.ripple},${(
          ripple.opacity * 0.28
        ).toFixed(3)})`;

        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    },
    [getWarpedPoint, globalColor]
  );

  // Animation loop
  const animate = useCallback(
    (now) => {
      const mouse = mouseRef.current;
      const target = targetMouseRef.current;

      mouse.x = lerpN(mouse.x, target.x, LERP_SPEED);
      mouse.y = lerpN(mouse.y, target.y, LERP_SPEED);

      draw(now);

      rafRef.current = requestAnimationFrame(animate);
    },
    [draw]
  );

  // Set up canvas and event listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const setSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      canvas.width = w;
      canvas.height = h;

      sizeRef.current = { w, h };
    };

    setSize();

    const onMouseMove = (e) => {
      targetMouseRef.current = {
        x: e.clientX,
        y: e.clientY,
      };
    };

    const onClick = (e) => {
      ripplesRef.current.push({
        x: e.clientX,
        y: e.clientY,
        radius: 0,
        opacity: 1,
        born: performance.now(),
      });
    };

    window.addEventListener("resize", setSize);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("click", onClick);

    rafRef.current = requestAnimationFrame(animate);

    // Cleanup
    return () => {
      window.removeEventListener("resize", setSize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("click", onClick);

      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [animate]);

  return (
    <div className={`kinetic-grid-root ${className}`}>
      <canvas
        ref={canvasRef}
        className="kinetic-grid-canvas"
        aria-hidden="true"
      />

      <div className="kinetic-grid-content">
        {children}
      </div>
    </div>
  );
}
