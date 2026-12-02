import { useEffect, useState } from "react";
import api, { errMsg, money } from "../../api";
import { useToast } from "../../context/ToastContext";
import { PageHead, StatCard } from "../../components/ui";

export default function Dashboard() {
  const toast = useToast();
  const [s, setS] = useState(null);

  useEffect(() => {
    api.get("/dashboard/stats").then((r) => setS(r.data)).catch((e) => toast.error(errMsg(e)));
  }, []);

  if (!s) return <div className="muted">Loading dashboard…</div>;

  return (
    <>
      <PageHead title="Dashboard" subtitle="Live overview of the hostel" />

      <div className="grid cols-4">
        <StatCard label="Total students" value={s.students.total} sub={`${s.students.allocated} with a room · ${s.students.unallocated} waiting`} />
        <StatCard label="Rooms" value={s.rooms.total} sub={`${s.rooms.vacant} vacant · ${s.rooms.full} full`} />
        <StatCard label="Beds available" value={s.beds.available} sub={`of ${s.beds.total} total`} tone="good" />
        <StatCard label="Open complaints" value={s.complaints.open} sub={`${s.complaints.inProgress} in progress · ${s.complaints.resolved} resolved`} tone={s.complaints.open ? "warn" : ""} />
      </div>

      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h2>Occupancy</h2>
          <div className="row spread" style={{ marginBottom: 8 }}>
            <span className="muted">{s.beds.occupied} of {s.beds.total} beds occupied</span>
            <strong>{s.beds.occupancyPercent}%</strong>
          </div>
          <div className="bar"><span style={{ width: `${s.beds.occupancyPercent}%` }} /></div>
        </div>
        <div className="card">
          <h2>Fees</h2>
          <div className="row spread">
            <div><div className="muted">Collected</div><div className="stat-value" style={{ color: "var(--green)" }}>{money(s.payments.collected)}</div></div>
            <div><div className="muted">Pending</div><div className="stat-value" style={{ color: "var(--amber)" }}>{money(s.payments.pending)}</div></div>
          </div>
        </div>
      </div>
    </>
  );
}
