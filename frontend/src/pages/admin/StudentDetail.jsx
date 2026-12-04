import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errMsg, fmtDate, ID_TYPES, openIdDocument, photoUrl, toFormData } from "../../api";
import { useToast } from "../../context/ToastContext";
import FileDrop from "../../components/FileDrop";
import IdCard from "../../components/IdCard";
import Modal from "../../components/Modal";
import { Avatar, Badge, IdStatus, PageHead, Skeleton } from "../../components/ui";

export default function StudentDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [s, setS] = useState(null);
  const [replace, setReplace] = useState(null); // "photo" | "id"
  const [file, setFile] = useState(null);
  const [idMeta, setIdMeta] = useState({ idType: "aadhaar", idNumber: "" });

  const load = useCallback(() => {
    api.get(`/students/${id}`).then((r) => setS(r.data.student)).catch((e) => toast.error(errMsg(e)));
  }, [id]);
  useEffect(load, [load]);

  if (!s) return <Skeleton h={240} />;
  const doc = s.idDocument || {};

  const verify = async (verified) => {
    try { await api.put(`/students/${id}/verify-id`, { verified }); toast.success(verified ? "ID verified" : "Verification removed"); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const view = () => openIdDocument(id).catch((e) => toast.error(errMsg(e)));

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Choose a file first");
    try {
      if (replace === "photo") await api.put(`/students/${id}/photo`, toFormData({}, { photo: file }));
      else await api.put(`/students/${id}/id-document`, toFormData(idMeta, { idFile: file }));
      toast.success(replace === "photo" ? "Photo updated" : "ID uploaded. It needs to be verified again.");
      setReplace(null); setFile(null); load();
    } catch (err) { toast.error(errMsg(err)); }
  };
  const removePhoto = async () => {
    if (!confirm("Remove this photo?")) return;
    try { await api.delete(`/students/${id}/photo`); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <>
      <PageHead title={s.name} subtitle={<><Link to="/admin/students">Students</Link> / {s.studentId}</>}>
        <Badge value={s.isActive ? "active" : "inactive"} />
        <IdStatus doc={doc} />
      </PageHead>

      <div className="grid cols-2">
        <div className="card">
          <div className="profile-head" style={{ marginBottom: 18 }}>
            <Avatar user={s} size={96} />
            <div className="stack">
              <div className="muted">{s.email}<br />{s.phone || "No phone"}</div>
              <div className="row gap">
                <button className="btn small light" onClick={() => { setFile(null); setReplace("photo"); }}>{s.photo ? "Change photo" : "Add photo"}</button>
                {s.photo && <button className="btn small danger" onClick={removePhoto}>Remove</button>}
              </div>
            </div>
          </div>
          <dl className="info-list">
            <dt>Course</dt><dd>{s.course || "—"}{s.year ? ` · Year ${s.year}` : ""}</dd>
            <dt>Gender</dt><dd style={{ textTransform: "capitalize" }}>{s.gender || "—"}</dd>
            <dt>Date of birth</dt><dd>{fmtDate(s.dateOfBirth)}</dd>
            <dt>Blood group</dt><dd>{s.bloodGroup || "—"}</dd>
            <dt>Guardian</dt><dd>{s.guardianName || "—"}{s.guardianPhone ? ` · ${s.guardianPhone}` : ""}</dd>
            <dt>Address</dt><dd>{s.address || "—"}</dd>
            <dt>Room</dt><dd>{s.room ? `${s.room.roomNumber} · Block ${s.room.block} · ${s.room.type}` : "Not allocated"}</dd>
            <dt>Joined</dt><dd>{fmtDate(s.createdAt)}</dd>
          </dl>
        </div>

        <div className="stack">
          <div className="card">
            <h2>Identity proof</h2>
            {doc.uploaded ? (
              <div className="doc-box">
                <div>
                  <strong>{ID_TYPES[doc.type] || "ID"}</strong>
                  <span className="sub">{doc.numberMasked || "Number not given"} · uploaded {fmtDate(doc.uploadedAt)}</span>
                  {doc.verified && <span className="sub">Verified on {fmtDate(doc.verifiedAt)}</span>}
                </div>
                <div className="row gap wrap">
                  <button className="btn small light" onClick={view}>View document</button>
                  {doc.verified
                    ? <button className="btn small danger" onClick={() => verify(false)}>Remove verification</button>
                    : <button className="btn small success" onClick={() => verify(true)}>Mark as verified</button>}
                </div>
              </div>
            ) : <p className="muted">No ID uploaded yet.</p>}
            <button className="btn small ghost" style={{ marginTop: 12 }} onClick={() => { setFile(null); setReplace("id"); }}>{doc.uploaded ? "Replace ID" : "Upload ID"}</button>
          </div>
          <div className="card">
            <h2>Resident card</h2>
            <IdCard student={s} />
          </div>
        </div>
      </div>

      {replace && (
        <Modal title={replace === "photo" ? "Student photo" : "Upload ID proof"} onClose={() => setReplace(null)} width={440}>
          <form onSubmit={upload}>
            {replace === "id" && (
              <div className="field-row">
                <div className="field"><label>ID type</label>
                  <select value={idMeta.idType} onChange={(e) => setIdMeta({ ...idMeta, idType: e.target.value })}>{Object.entries(ID_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </div>
                <div className="field"><label>ID number</label><input value={idMeta.idNumber} onChange={(e) => setIdMeta({ ...idMeta, idNumber: e.target.value })} /></div>
              </div>
            )}
            <FileDrop round={replace === "photo"} accept={replace === "photo" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf"} hint="Up to 5 MB" file={file} onChange={setFile} onError={toast.error} existingUrl={replace === "photo" ? photoUrl(s.photo) : ""} />
            <div className="modal-foot"><button type="button" className="btn ghost" onClick={() => setReplace(null)}>Cancel</button><button className="btn">Upload</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
