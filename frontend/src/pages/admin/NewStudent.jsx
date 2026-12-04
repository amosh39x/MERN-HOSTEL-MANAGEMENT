import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errMsg, ID_TYPES, toFormData } from "../../api";
import { useToast } from "../../context/ToastContext";
import FileDrop from "../../components/FileDrop";
import StudentFields from "../../components/StudentFields";
import { CopyButton, PageHead } from "../../components/ui";

const blank = { name: "", email: "", password: "", phone: "", gender: "", dateOfBirth: "", bloodGroup: "", course: "", year: "", guardianName: "", guardianPhone: "", address: "", idType: "aadhaar", idNumber: "", roomId: "" };

export default function NewStudent() {
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [photo, setPhoto] = useState(null);
  const [idFile, setIdFile] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null); // { student, temporaryPassword }

  useEffect(() => {
    api.get("/rooms", { params: { status: "available" } }).then((r) => setRooms(r.data.rooms)).catch(() => {});
  }, [created]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = { ...form };
      if (!idFile) { delete data.idType; delete data.idNumber; }
      const r = await api.post("/students", toFormData(data, { photo, idFile }));
      setCreated({ ...r.data, password: form.password });
      toast.success(r.data.message);
    } catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  const again = () => { setCreated(null); setForm(blank); setPhoto(null); setIdFile(null); };

  if (created) {
    const s = created.student;
    const pw = created.temporaryPassword || "(the password you entered)";
    return (
      <>
        <PageHead title="Account created" subtitle={`${s.name} can sign in now.`} />
        <div className="credentials" style={{ maxWidth: 640 }}>
          <strong>Share these sign-in details with the student</strong>
          <dl>
            <dt>Student ID</dt><dd>{s.studentId}</dd><span />
            <dt>Email</dt><dd>{s.email}</dd><CopyButton text={s.email} onCopied={() => toast.success("Email copied")} />
            <dt>Password</dt><dd>{pw}</dd>{created.temporaryPassword ? <CopyButton text={pw} onCopied={() => toast.success("Password copied")} /> : <span />}
          </dl>
          {created.temporaryPassword && <p className="sub" style={{ marginTop: 12 }}>This password is shown only once. Ask the student to change it after signing in.</p>}
        </div>
        <div className="row gap wrap" style={{ marginTop: 18 }}>
          <button className="btn" onClick={again}>Add another student</button>
          <button className="btn light" onClick={() => navigate(`/admin/students/${s._id}`)}>Open student</button>
          <Link className="btn ghost" style={{ textDecoration: "none" }} to="/admin/students">All students</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead title="New student account" subtitle="Creates the login, hostel ID and, if you choose, allocates a bed in one go." />
      <form onSubmit={submit} className="form-grid">
        <div className="card">
          <h2>Account</h2>
          <div className="field-row">
            <div className="field"><label>Full name</label><input required value={form.name} onChange={set("name")} /></div>
            <div className="field"><label>Email</label><input type="email" required value={form.email} onChange={set("email")} /></div>
          </div>
          <div className="field"><label>Password</label>
            <input type="text" minLength={6} value={form.password} onChange={set("password")} placeholder="Leave empty to generate a secure one" autoComplete="off" />
          </div>
          <hr className="divider" />
          <h2>Personal details</h2>
          <StudentFields form={form} set={set} />
        </div>

        <div className="stack">
          <div className="card">
            <h2>Photo</h2>
            <FileDrop round accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WEBP, up to 5 MB" file={photo} onChange={setPhoto} onError={toast.error} />
          </div>
          <div className="card">
            <h2>ID proof</h2>
            <div className="field"><label>ID type</label>
              <select value={form.idType} onChange={set("idType")}>{Object.entries(ID_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
            <div className="field"><label>ID number</label><input value={form.idNumber} onChange={set("idNumber")} placeholder="Only the last 4 are stored" /></div>
            <FileDrop accept="image/jpeg,image/png,image/webp,application/pdf" hint="Photo or PDF, up to 5 MB" file={idFile} onChange={setIdFile} onError={toast.error} />
          </div>
          <div className="card">
            <h2>Room (optional)</h2>
            <div className="field">
              <select value={form.roomId} onChange={set("roomId")}>
                <option value="">Allocate later</option>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.roomNumber} · Block {r.block} · {r.type} · {r.availableBeds} free</option>)}
              </select>
            </div>
            <button className="btn full" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
          </div>
        </div>
      </form>
    </>
  );
}
