import { useEffect, useState } from "react";
import api, { errMsg, fmtDate, money } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { Link } from "react-router-dom";
import IdCard from "../../components/IdCard";
import { Empty, IdStatus, PageHead, StatCard } from "../../components/ui";

export default function Home() {
  const { user } = useAuth();
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [fees, setFees] = useState({ totalPending: 0, totalPaid: 0 });
  const [openComplaints, setOpenComplaints] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/notices"), api.get("/payments"), api.get("/complaints")])
      .then(([n, p, c]) => {
        setNotices(n.data.notices);
        setFees(p.data);
        setOpenComplaints(c.data.complaints.filter((x) => x.status !== "resolved").length);
      })
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoaded(true));
  }, []);

  const room = user.room;
  const dash = (v) => (loaded ? v : "…");

  return (
    <>
      <PageHead title={`Hello, ${user.name.split(" ")[0]}`} subtitle="Your hostel at a glance" />

      {(!user.photo || !user.idDocument?.uploaded) && (
        <div className="card row spread wrap gap" style={{ marginBottom: 16, borderColor: "var(--signal)" }}>
          <div><strong>Finish your profile</strong><p className="muted">Add {[!user.photo && "a photo", !user.idDocument?.uploaded && "your ID proof"].filter(Boolean).join(" and ")} so the warden can verify you.</p></div>
          <Link className="btn" to="/student/profile" style={{ textDecoration: "none" }}>Add now</Link>
        </div>
      )}

      <div className="grid cols-4" style={{ marginBottom: 16 }}>
        <StatCard label="My room" value={room ? room.roomNumber : "—"} sub={room ? `Block ${room.block} · Floor ${room.floor}` : "Not allocated yet"} tone={room ? "good" : "warn"} />
        <StatCard label="Fees pending" value={dash(money(fees.totalPending))} tone={loaded && fees.totalPending ? "warn" : "good"} />
        <StatCard label="Fees paid" value={dash(money(fees.totalPaid))} />
        <StatCard label="Active complaints" value={dash(openComplaints)} />
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h2>Room details</h2>
          {room ? (
            <dl className="info-list">
              <dt>Room number</dt><dd>{room.roomNumber}</dd>
              <dt>Block / Floor</dt><dd>{room.block} / {room.floor}</dd>
              <dt>Type</dt><dd style={{ textTransform: "capitalize" }}>{room.type}</dd>
              <dt>Rent</dt><dd>{money(room.pricePerMonth)} / month</dd>
            </dl>
          ) : (
            <Empty>No room allocated yet. The warden will assign one soon.</Empty>
          )}
        </div>

        <div className="card">
          <div className="row spread"><h2>Resident card</h2><IdStatus doc={user.idDocument} /></div>
          <IdCard student={user} />
        </div>

        <div className="card">
          <h2>Notice board</h2>
          {!loaded ? <Empty>Loading…</Empty> : notices.length === 0 ? <Empty>No notices.</Empty> : notices.slice(0, 5).map((n) => (
            <div className="notice" key={n._id}>
              <strong>{n.title}</strong>
              <p>{n.message}</p>
              <span className="sub">{fmtDate(n.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
