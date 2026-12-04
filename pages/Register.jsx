import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", course: "", year: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/student"} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({ ...form, year: form.year ? Number(form.year) : undefined });
      navigate("/student", { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand-mark">H</div>
        <h1>Create student account</h1>
        <p className="muted" style={{ marginBottom: 22 }}>Your details are saved in the hostel database.</p>

        {error && <div className="error-text">{error}</div>}

        <div className="field"><label>Full name</label><input required value={form.name} onChange={set("name")} /></div>
        <div className="field"><label>Email</label><input type="email" required value={form.email} onChange={set("email")} /></div>
        <div className="field"><label>Password (min 6 characters)</label><input type="password" minLength={6} required value={form.password} onChange={set("password")} /></div>
        <div className="field-row">
          <div className="field"><label>Phone</label><input value={form.phone} onChange={set("phone")} /></div>
          <div className="field"><label>Year</label>
            <select value={form.year} onChange={set("year")}>
              <option value="">—</option>
              {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
        <div className="field"><label>Course</label><input placeholder="e.g. B.E. CSE" value={form.course} onChange={set("course")} /></div>

        <button className="btn full" disabled={busy}>{busy ? "Creating…" : "Register"}</button>
        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
