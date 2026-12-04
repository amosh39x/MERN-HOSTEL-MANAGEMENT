import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg, ID_TYPES, toFormData } from "../api";
import { useToast } from "../context/ToastContext";
import FileDrop from "../components/FileDrop";
import StudentFields from "../components/StudentFields";
import ThemeToggle from "../components/ThemeToggle";

const STEPS = ["Account", "Your details", "Photo & ID"];

const strength = (p) => {
  let n = 0;
  if (p.length >= 6) n++; if (p.length >= 10) n++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) n++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) n++;
  return [["Too short", "var(--red)"], ["Weak", "var(--red)"], ["Okay", "var(--signal)"], ["Good", "var(--green)"], ["Strong", "var(--green)"]][p.length < 6 ? 0 : n];
};

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", phone: "", gender: "", dateOfBirth: "", bloodGroup: "", course: "", year: "", guardianName: "", guardianPhone: "", address: "", idType: "aadhaar", idNumber: "" });
  const [photo, setPhoto] = useState(null);
  const [idFile, setIdFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/student"} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const [label, color] = strength(form.password);

  const next = (e) => {
    e.preventDefault();
    setError("");
    if (step === 0 && form.password !== form.confirm) return setError("The two passwords don't match");
    setStep(step + 1);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { confirm, ...data } = form;
      if (!idFile) { delete data.idType; delete data.idNumber; }
      await register(toFormData(data, { photo, idFile }));
      toast.success("Account created. Welcome!");
      navigate("/student", { replace: true });
    } catch (err) {
      setError(errMsg(err));
      if (/email/i.test(errMsg(err))) setStep(0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card wide" onSubmit={step < 2 ? next : submit}>
        <div className="row spread">
          <div className="brand-mark">H</div>
          <ThemeToggle />
        </div>
        <h1>Create student account</h1>
        <p className="muted">Your details are saved securely in the hostel database.</p>

        <div className="stepper" aria-label="Progress">
          {STEPS.map((s, i) => <div key={s} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}>{i + 1}. {s}</div>)}
        </div>

        {error && <div className="error-text" role="alert">{error}</div>}

        {step === 0 && (
          <>
            <div className="field"><label>Full name</label><input required autoFocus value={form.name} onChange={set("name")} /></div>
            <div className="field"><label>Email</label><input type="email" required value={form.email} onChange={set("email")} /></div>
            <div className="field-row">
              <div className="field">
                <label>Password</label>
                <input type="password" minLength={6} required value={form.password} onChange={set("password")} autoComplete="new-password" />
                <div className="strength"><span style={{ width: `${form.password ? (strength(form.password)[0] === "Too short" ? 10 : (["Weak", "Okay", "Good", "Strong"].indexOf(label) + 1) * 25) : 0}%`, background: color }} /></div>
                <span className="sub">{form.password ? label : "At least 6 characters"}</span>
              </div>
              <div className="field"><label>Confirm password</label><input type="password" required value={form.confirm} onChange={set("confirm")} autoComplete="new-password" /></div>
            </div>
          </>
        )}

        {step === 1 && <StudentFields form={form} set={set} />}

        {step === 2 && (
          <>
            <FileDrop round label="Profile photo" hint="JPG, PNG or WEBP, up to 5 MB" accept="image/jpeg,image/png,image/webp" file={photo} onChange={setPhoto} onError={toast.error} />
            <hr className="divider" />
            <div className="field-row">
              <div className="field"><label>ID type</label>
                <select value={form.idType} onChange={set("idType")}>{Object.entries(ID_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </div>
              <div className="field"><label>ID number</label><input value={form.idNumber} onChange={set("idNumber")} placeholder="Only the last 4 are stored" /></div>
            </div>
            <FileDrop label="ID proof (photo or PDF)" hint="The warden verifies it. Only you and the warden can open it." accept="image/jpeg,image/png,image/webp,application/pdf" file={idFile} onChange={setIdFile} onError={toast.error} />
            <p className="sub" style={{ marginBottom: 12 }}>You can skip the photo and ID now and add them later from your profile.</p>
          </>
        )}

        <div className="row spread" style={{ marginTop: 8 }}>
          {step > 0 ? <button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>Back</button> : <span />}
          <button className="btn" disabled={busy}>{step < 2 ? "Continue" : busy ? "Creating account…" : "Create account"}</button>
        </div>

        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
