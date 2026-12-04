import { useEffect, useState } from "react";
import api, { errMsg, fmtDate, ID_TYPES, openIdDocument, toFormData } from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import FileDrop from "../components/FileDrop";
import IdCard from "../components/IdCard";
import StudentFields, { dateInput } from "../components/StudentFields";
import { Avatar, IdStatus, PageHead } from "../components/ui";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({});
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [photo, setPhoto] = useState(null);
  const [idFile, setIdFile] = useState(null);
  const [idMeta, setIdMeta] = useState({ idType: "aadhaar", idNumber: "" });
  const isStudent = user.role === "student";
  const doc = user.idDocument || {};

  useEffect(() => {
    setForm({
      name: user.name || "", phone: user.phone || "", gender: user.gender || "", dateOfBirth: dateInput(user.dateOfBirth), bloodGroup: user.bloodGroup || "",
      course: user.course || "", year: user.year || "", guardianName: user.guardianName || "", guardianPhone: user.guardianPhone || "", address: user.address || "",
    });
  }, [user]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/me", { ...form, year: form.year ? Number(form.year) : undefined });
      await refreshUser();
      toast.success("Profile updated");
    } catch (err) { toast.error(errMsg(err)); }
  };

  const savePhoto = async () => {
    try { await api.put("/auth/me/photo", toFormData({}, { photo })); setPhoto(null); await refreshUser(); toast.success("Photo updated"); }
    catch (err) { toast.error(errMsg(err)); }
  };
  const removePhoto = async () => {
    try { await api.delete("/auth/me/photo"); await refreshUser(); toast.success("Photo removed"); } catch (err) { toast.error(errMsg(err)); }
  };
  const saveId = async () => {
    try {
      await api.put("/auth/me/id-document", toFormData(idMeta, { idFile }));
      setIdFile(null); await refreshUser(); toast.success("ID uploaded. The warden will verify it.");
    } catch (err) { toast.error(errMsg(err)); }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/change-password", pw);
      setPw({ currentPassword: "", newPassword: "" });
      toast.success("Password changed");
    } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Profile" subtitle={user.studentId ? `${user.email} · ${user.studentId}` : user.email} />
      <div className="grid cols-2">
        <div className="stack">
          <div className="card">
            <h2>Photo</h2>
            <div className="row gap wrap" style={{ alignItems: "flex-start" }}>
              {!photo && <Avatar user={user} size={120} />}
              <div style={{ flex: 1, minWidth: 190 }}>
                <FileDrop round={!!photo} accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WEBP, up to 5 MB" file={photo} onChange={setPhoto} onError={toast.error} />
                <div className="row gap">
                  {photo && <button className="btn small" onClick={savePhoto}>Save photo</button>}
                  {user.photo && !photo && <button className="btn small danger" onClick={removePhoto}>Remove photo</button>}
                </div>
              </div>
            </div>
          </div>

          {isStudent && (
            <div className="card">
              <div className="row spread"><h2>Identity proof</h2><IdStatus doc={doc} /></div>
              {doc.uploaded && (
                <div className="doc-box" style={{ marginBottom: 14 }}>
                  <div><strong>{ID_TYPES[doc.type] || "ID"}</strong><span className="sub">{doc.numberMasked || "Number not given"} · uploaded {fmtDate(doc.uploadedAt)}</span></div>
                  <button className="btn small light" onClick={() => openIdDocument(user._id).catch((e) => toast.error(errMsg(e)))}>View my ID</button>
                </div>
              )}
              <div className="field-row">
                <div className="field"><label>ID type</label>
                  <select value={idMeta.idType} onChange={(e) => setIdMeta({ ...idMeta, idType: e.target.value })}>{Object.entries(ID_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </div>
                <div className="field"><label>ID number</label><input value={idMeta.idNumber} onChange={(e) => setIdMeta({ ...idMeta, idNumber: e.target.value })} placeholder="Only the last 4 are stored" /></div>
              </div>
              <FileDrop accept="image/jpeg,image/png,image/webp,application/pdf" hint="Photo or PDF, up to 5 MB. Only you and the warden can open it." file={idFile} onChange={setIdFile} onError={toast.error} />
              {idFile && <button className="btn small" onClick={saveId}>{doc.uploaded ? "Replace ID" : "Upload ID"}</button>}
              {doc.uploaded && !idFile && <p className="sub">Uploading a new file means the warden has to verify it again.</p>}
            </div>
          )}
        </div>

        <div className="stack">
          <form className="card" onSubmit={save}>
            <h2>Personal details</h2>
            <div className="field"><label>Name</label><input required value={form.name || ""} onChange={set("name")} /></div>
            {isStudent ? <StudentFields form={form} set={set} /> : <div className="field"><label>Phone</label><input value={form.phone || ""} onChange={set("phone")} /></div>}
            <button className="btn">Save changes</button>
          </form>

          <form className="card" onSubmit={changePw}>
            <h2>Change password</h2>
            <div className="field"><label>Current password</label><input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
            <div className="field"><label>New password</label><input type="password" minLength={6} required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
            <button className="btn">Update password</button>
          </form>
        </div>
      </div>
    </>
  );
}
