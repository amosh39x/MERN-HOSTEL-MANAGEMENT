import useCountUp from "../hooks/useCountUp";
import { photoUrl } from "../api";

export const Badge = ({ value }) => <span className={`badge ${String(value).replace(/\s/g, "-")}`}>{value}</span>;

// Number that counts up when it first appears
export const CountUp = ({ value, prefix = "", format }) => {
  const v = useCountUp(value);
  return <>{prefix}{format ? format(v) : v.toLocaleString("en-IN")}</>;
};

export const StatCard = ({ label, value, sub, tone = "", count = false }) => (
  <div className={`stat ${tone}`}>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{count && typeof value === "number" ? <CountUp value={value} /> : value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export const PageHead = ({ title, subtitle, children }) => (
  <div className="page-head">
    <div>
      <h1>{title}</h1>
      {subtitle && <p className="muted">{subtitle}</p>}
    </div>
    <div className="row gap wrap">{children}</div>
  </div>
);

// Round photo, or coloured initials when there is no photo
const hue = (s = "") => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
export const Avatar = ({ user, size = 36 }) => {
  const name = user?.name || "?";
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (user?.photo) return <img className="avatar" style={style} src={photoUrl(user.photo)} alt={name} loading="lazy" />;
  return <span className="avatar initials" style={{ ...style, background: `hsl(${hue(name)} 38% 38%)` }} aria-label={name}>{initials}</span>;
};

export const Skeleton = ({ h = 18, w = "100%", style }) => <div className="skeleton" style={{ height: h, width: w, ...style }} />;

export const CopyButton = ({ text, label = "Copy", onCopied }) => (
  <button type="button" className="btn small light" onClick={async () => { await navigator.clipboard?.writeText(text); onCopied?.(); }}>{label}</button>
);

export const IdStatus = ({ doc }) => {
  const s = doc?.verified ? "verified" : doc?.uploaded ? "pending" : "missing";
  const label = { verified: "ID verified", pending: "ID awaiting check", missing: "No ID uploaded" }[s];
  return <span className={`badge id-${s}`}>{label}</span>;
};
