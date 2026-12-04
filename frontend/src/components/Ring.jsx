import { useEffect, useState } from "react";

// Circular progress that animates from empty to `percent`
export default function Ring({ percent = 0, size = 150, stroke = 14, children }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(percent), 80); return () => clearTimeout(t); }, [percent]);
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${percent}% occupied`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--primary)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.2,.7,.2,1)" }} />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}
