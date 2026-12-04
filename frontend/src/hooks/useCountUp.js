import { useEffect, useRef, useState } from "react";

// Counts from 0 up to `target` once. Shows the final number straight away if the user prefers reduced motion.
export default function useCountUp(target, duration = 1100) {
  const [value, setValue] = useState(0);
  const raf = useRef();
  useEffect(() => {
    const n = Number(target) || 0;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || n === 0) { setValue(n); return; }
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      setValue(Math.round(n * (1 - Math.pow(1 - p, 3)))); // ease-out
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return value;
}
