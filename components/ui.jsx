export const Badge = ({ value }) => <span className={`badge ${String(value).replace(/\s/g, "-")}`}>{value}</span>;

export const StatCard = ({ label, value, sub, tone = "" }) => (
  <div className={`stat ${tone}`}>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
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
    <div className="row gap">{children}</div>
  </div>
);
