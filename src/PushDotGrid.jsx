import {
  useEffect,
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from "react";
import PropTypes from "prop-types";

const wrapperStyle = {
  position: "relative",
  width: "100%",
  height: "100%",
  overflow: "hidden",
};

const canvasStyle = {
  display: "block",
  width: "100%",
  height: "100%",
  cursor: "none",
};

const PushDotGrid = forwardRef(function PushDotGrid(
  {
    type = "push",
    dotSpace = 28,
    dotRadius = 1,
    strength = 0.35,
    maxDist = 120,
    className,
    style,
  },
  ref
) {
  const canvasRef = useRef(null);
  const wrapperRef = useRef(null);
  const animRef = useRef(null);
  const dotsRef = useRef([]);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const sizeRef = useRef({ width: 0, height: 0 });

  const directionMultiplier = type === "push" ? -1 : 1;

  const initDots = useCallback(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const rect = wrapper.getBoundingClientRect();
    const width = (canvas.width = rect.width);
    const height = (canvas.height = rect.height);
    sizeRef.current = { width, height };

    const cols = Math.ceil(width / dotSpace) + 1;
    const rows = Math.ceil(height / dotSpace) + 1;

    const dots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * dotSpace;
        const y = r * dotSpace;
        dots.push({ ox: x, oy: y, x, y });
      }
    }
    dotsRef.current = dots;
  }, [dotSpace]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (document.hidden) {
      animRef.current = requestAnimationFrame(draw);
      return;
    }

    const ctx = canvas.getContext("2d");
    const { width, height } = sizeRef.current;
    const dots = dotsRef.current;
    const mouse = mouseRef.current;

    ctx.clearRect(0, 0, width, height);

    for (const d of dots) {
      const dx = mouse.x - d.ox;
      const dy = mouse.y - d.oy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < maxDist) {
        const force = (1 - dist / maxDist) * strength;
        const targetX =
          d.ox + directionMultiplier * dx * force * (maxDist / dist);
        const targetY =
          d.oy + directionMultiplier * dy * force * (maxDist / dist);
        d.x += (targetX - d.x) * 0.15;
        d.y += (targetY - d.y) * 0.15;
      } else {
        d.x += (d.ox - d.x) * 0.1;
        d.y += (d.oy - d.y) * 0.1;
      }

      const distFinal = Math.sqrt(
        (mouse.x - d.x) ** 2 + (mouse.y - d.y) ** 2
      );
      const proximity = Math.max(0, 1 - distFinal / maxDist);
      const alpha = 0.18 + proximity * 0.72;
      const radius = dotRadius + proximity * 1.8;

      const r = Math.round(160 + proximity * 95);
      const g = Math.round(160 + proximity * 95);
      const b = Math.round(180 + proximity * 75);

      ctx.beginPath();
      ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.fill();
    }

    animRef.current = requestAnimationFrame(draw);
  }, [dotRadius, strength, maxDist, directionMultiplier]);

  const onMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const onMouseLeave = useCallback(() => {
    mouseRef.current = { x: -9999, y: -9999 };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      reset() {
        cancelAnimationFrame(animRef.current);
        initDots();
        draw();
      },
    }),
    [initDots, draw]
  );

  useEffect(() => {
    const wrapper = wrapperRef.current;
    initDots();
    draw();

    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(animRef.current);
      initDots();
      draw();
    });
    ro.observe(wrapper);

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);

    return () => {
      cancelAnimationFrame(animRef.current);
      ro.disconnect();
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [initDots, draw, onMouseMove, onMouseLeave]);

  return (
    <div
      ref={wrapperRef}
      className={className}
      style={{ ...wrapperStyle, ...style }}
    >
      <canvas ref={canvasRef} style={canvasStyle} />
    </div>
  );
});

PushDotGrid.propTypes = {
  type: PropTypes.oneOf(["push", "pull"]),
  dotSpace: PropTypes.number,
  dotRadius: PropTypes.number,
  strength: PropTypes.number,
  maxDist: PropTypes.number,
  className: PropTypes.string,
  style: PropTypes.object,
};

export default PushDotGrid;
