import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import api, { money } from "../api";
import { useAuth } from "../context/AuthContext";
import BedMap from "../components/BedMap";
import ThemeToggle from "../components/ThemeToggle";
import { CountUp, Skeleton } from "../components/ui";

export default function Landing() {
  const { user, loading } = useAuth();
  const [s, setS] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const load = () => api.get("/public/stats").then((r) => { setS(r.data); setFailed(false); }).catch(() => setFailed(true));
    load();
    const t = setInterval(load, 30000); // keep the numbers live
    return () => clearInterval(t);
  }, []);

  if (!loading && user) return <Navigate to={user.role === "admin" ? "/admin" : "/student"} replace />;

  return (
    <div className="landing">
      <nav className="land-nav" aria-label="Main">
        <span className="brand-mark sm">H</span>
        <span className="brand-name">Hostel Management</span>
        <span className="grow" />
        <ThemeToggle />
        <Link className="btn outline" to="/login">Sign in</Link>
        <Link className="btn" to="/register">Create account</Link>
      </nav>

      <header className="land-hero">
        <div>
          <h1>See which beds are free before you walk in.</h1>
          <p className="lede">
            Live numbers from the warden's desk. Create your account, upload your photo and ID,
            and the warden can verify you and allocate a room.
          </p>
          <div className="land-cta">
            <Link className="btn lg" to="/register">Create student account</Link>
            <Link className="btn lg outline" to="/login">Sign in</Link>
          </div>
          <div className="counters">
            <div className="counter accent"><b>{s ? <CountUp value={s.beds.available} /> : "–"}</b><span>beds free tonight</span></div>
            <div className="counter"><b>{s ? <CountUp value={s.students} /> : "–"}</b><span>students living here</span></div>
            <div className="counter"><b>{s ? <CountUp value={s.rooms.total} /> : "–"}</b><span>rooms in {s ? s.blocks : "–"} blocks</span></div>
          </div>
        </div>

        <section className="map-panel" aria-labelledby="mapt">
          <header>
            <h2 id="mapt">Tonight's beds</h2>
            <span className="muted">{s ? `${s.beds.occupied} of ${s.beds.total} taken` : ""}</span>
          </header>
          {s ? (s.beds.total > 0 ? <BedMap total={s.beds.total} occupied={s.beds.occupied} size="lg" /> : <p className="muted">No rooms have been added yet.</p>)
            : failed ? <p className="muted">Live numbers are unavailable right now. Please check that the server is running.</p>
            : <Skeleton h={180} />}
          <div className="legend"><span className="l-taken">Taken</span><span className="l-free">Free</span></div>
        </section>
      </header>

      <section className="land-section" aria-labelledby="types">
        <h2 id="types">What's free by room type</h2>
        <div className="types">
          {s ? s.types.map((t) => (
            <div key={t.type} className={`type-card ${t.freeBeds ? "" : "none"}`}>
              <h3>{t.type}</h3>
              <div className="price">from {money(t.fromPrice)} / month</div>
              <div className="free">{t.freeBeds} <small>{t.freeBeds === 1 ? "bed free" : "beds free"} in {t.rooms} {t.rooms === 1 ? "room" : "rooms"}</small></div>
            </div>
          )) : [0, 1, 2].map((i) => <Skeleton key={i} h={110} />)}
        </div>
      </section>

      <section className="land-section" aria-labelledby="how">
        <h2 id="how">How you get a room</h2>
        <ol className="steps">
          <li><strong>Create your account</strong><span>Name, course, guardian details, a photo and a scan of your ID.</span></li>
          <li><strong>The warden checks your ID</strong><span>You'll see "ID verified" on your dashboard once it's done.</span></li>
          <li><strong>Get your room</strong><span>Your room, fees, receipts and resident card are in one place.</span></li>
        </ol>
      </section>

      <footer className="land-foot"><span>Hostel Management System</span><span>Warden? <Link to="/login">Sign in to the admin panel</Link></span></footer>
    </div>
  );
}
