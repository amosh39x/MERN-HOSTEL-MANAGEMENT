import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api";
import ThemeToggle from "../components/ThemeToggle";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/student"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      navigate(u.role === "admin" ? "/admin" : "/student", { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="row spread"><div className="brand-mark">H</div><ThemeToggle /></div>
        <h1>Hostel Management System</h1>
        <p className="muted" style={{ marginBottom: 22 }}>Sign in to continue</p>

        {error && <div className="error-text">{error}</div>}

        <div className="field">
          <label>Email</label>
          <input type="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field">
          <label>Password</label>
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>

        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
          New student? <Link to="/register">Create an account</Link> · <Link to="/">See free beds</Link>
        </p>
        
      </form>
    </div>
  );
}
