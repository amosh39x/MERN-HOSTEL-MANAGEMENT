import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg, fmtDate, money } from "../../api";
import { useToast } from "../../context/ToastContext";
import BedMap from "../../components/BedMap";
import Ring from "../../components/Ring";
import { Avatar, CountUp, PageHead, Skeleton, StatCard, Badge } from "../../components/ui";

const monthLabel = (m) => new Date(`${m}-01`).toLocaleDateString("en-IN", { month: "short" });
const compact = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(0)}k` : `₹${n}`);

// grows from 0 on first paint
function useGrow(deps) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, deps);
  return on;
}

export default function Dashboard() {
  const toast = useToast();
  const [s, setS] = useState(null);
  const grown = useGrow([s]);

  useEffect(() => {
    api.get("/dashboard/stats").then((r) => setS(r.data)).catch((e) => toast.error(errMsg(e)));
  }, []);

  if (!s) return (<><PageHead title="Dashboard" subtitle="Live overview of the hostel" /><div className="grid cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={96} />)}</div></>);

  const maxFee = Math.max(...s.feesByMonth.map((m) => m.paid + m.pending), 1);
  const maxCat = Math.max(...s.complaintCategories.map((c) => c.count), 1);
  const needsId = s.idChecks.pending;

  return (
    <>
      <PageHead title="Dashboard" subtitle="Live overview of the hostel">
        <Link className="btn" to="/admin/students/new" style={{ textDecoration: "none" }}>+ New student account</Link>
      </PageHead>

      <div className="grid cols-4">
        <StatCard count label="Total students" value={s.students.total} sub={`${s.students.allocated} with a room · ${s.students.unallocated} waiting`} />
        <StatCard count label="Rooms" value={s.rooms.total} sub={`${s.rooms.withFreeBed} with a free bed · ${s.rooms.full} full`} />
        <StatCard count label="Beds available" value={s.beds.available} sub={`of ${s.beds.total} total`} tone="good" />
        <StatCard count label="Open complaints" value={s.complaints.open} sub={`${s.complaints.inProgress} in progress · ${s.complaints.resolved} resolved`} tone={s.complaints.open ? "warn" : ""} />
      </div>

      <div className="dash-grid">
        <div className="card span-5">
          <h2>Occupancy</h2>
          <div className="big-split">
            <Ring percent={s.beds.occupancyPercent}>
              <b><CountUp value={s.beds.occupancyPercent} />%</b><span>occupied</span>
            </Ring>
            <div style={{ flex: 1, minWidth: 180 }}>
              <p><strong>{s.beds.occupied}</strong> of {s.beds.total} beds taken</p>
              <p className="muted" style={{ marginBottom: 12 }}><strong style={{ color: "var(--amber)" }}>{s.beds.available}</strong> still free</p>
              <div className="legend"><span className="l-taken">Taken</span><span className="l-free">Free</span></div>
            </div>
          </div>
          <div style={{ marginTop: 18 }}><BedMap total={s.beds.total} occupied={s.beds.occupied} size="sm" /></div>
        </div>

        <div className="card span-7">
          <h2>Occupancy by block</h2>
          {s.blocks.length === 0 ? <p className="muted">Add rooms to see blocks here.</p> : s.blocks.map((b) => {
            const pct = b.beds ? Math.round((b.occupied / b.beds) * 100) : 0;
            return (
              <div className="hbar" key={b.block} title={`${b.occupied} of ${b.beds} beds taken`}>
                <span><strong>Block {b.block}</strong></span>
                <div className="track"><div className="fill" style={{ width: grown ? `${pct}%` : 0 }} /></div>
                <span className="val">{b.occupied}/{b.beds}</span>
              </div>
            );
          })}
          <p className="sub" style={{ marginTop: 10 }}>{s.blocks.reduce((n, b) => n + b.rooms, 0)} rooms across {s.blocks.length} blocks</p>
        </div>

        <div className="card span-7">
          <div className="row spread"><h2>Fees, last 6 months</h2><div className="legend"><span className="l-taken">Paid</span><span className="l-free">Pending</span></div></div>
          <div className="row spread" style={{ marginBottom: 6 }}>
            <span className="muted">Collected <strong style={{ color: "var(--green)" }}>{money(s.payments.collected)}</strong></span>
            <span className="muted">Pending <strong style={{ color: "var(--amber)" }}>{money(s.payments.pending)}</strong></span>
          </div>
          <div className="cols-chart" role="img" aria-label="Fees paid and pending by month">
            {s.feesByMonth.map((m) => {
              const total = m.paid + m.pending;
              return (
                <div className="col" key={m.month} title={`${monthLabel(m.month)}: ${money(m.paid)} paid, ${money(m.pending)} pending`}>
                  <span className="sub">{total ? compact(total) : ""}</span>
                  <div className="stack-bar" style={{ height: grown ? `${(total / maxFee) * 82}%` : 0, minHeight: total ? 4 : 0 }}>
                    <div className="seg-paid" style={{ flex: m.paid }} /><div className="seg-pending" style={{ flex: m.pending }} />
                  </div>
                  <span className="lab">{monthLabel(m.month)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card span-5">
          <h2>Complaints by category</h2>
          {s.complaintCategories.length === 0 ? <p className="muted">No complaints so far.</p> : s.complaintCategories.map((c) => (
            <div className="hbar" key={c.category} style={{ gridTemplateColumns: "92px 1fr 30px" }}>
              <span style={{ textTransform: "capitalize" }}>{c.category}</span>
              <div className="track"><div className="fill alt" style={{ width: grown ? `${(c.count / maxCat) * 100}%` : 0 }} /></div>
              <span className="val">{c.count}</span>
            </div>
          ))}
        </div>

        <div className="card span-4">
          <h2>ID checks</h2>
          <div className="stack">
            <div className="row spread"><span>Verified</span><strong style={{ color: "var(--green)" }}>{s.idChecks.verified}</strong></div>
            <div className="row spread"><span>Waiting for your check</span><strong style={{ color: "var(--amber)" }}>{s.idChecks.pending}</strong></div>
            <div className="row spread"><span>No ID uploaded</span><strong>{s.idChecks.missing}</strong></div>
          </div>
          {needsId > 0 && <Link className="btn light small" style={{ marginTop: 14, display: "inline-block", textDecoration: "none" }} to="/admin/students">Review {needsId} {needsId === 1 ? "ID" : "IDs"}</Link>}
        </div>

        <div className="card span-4">
          <h2>New students</h2>
          <div className="mini-list">
            {s.recentStudents.length === 0 && <p className="muted">No students yet.</p>}
            {s.recentStudents.map((u) => (
              <div key={u._id}><Avatar user={u} /><div className="grow"><Link to={`/admin/students/${u._id}`}><strong>{u.name}</strong></Link><span className="sub">{u.studentId} · {u.room ? `Room ${u.room.roomNumber}` : "No room yet"}</span></div></div>
            ))}
          </div>
        </div>

        <div className="card span-4">
          <h2>Latest complaints</h2>
          <div className="mini-list">
            {s.recentComplaints.length === 0 && <p className="muted">Nothing to handle.</p>}
            {s.recentComplaints.map((c) => (
              <div key={c._id}><div className="grow"><strong>{c.title}</strong><span className="sub">{c.student?.name} · {fmtDate(c.createdAt)}</span></div><Badge value={c.status} /></div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
