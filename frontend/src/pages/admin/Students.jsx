import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import Modal from "../../components/Modal";
import { Avatar, Badge, Empty, IdStatus, PageHead } from "../../components/ui";

const blank = { name: "", email: "", password: "", phone: "", course: "", year: "", guardianName: "", guardianPhone: "", address: "" };

export default function Students() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [allocs, setAllocs] = useState({}); // studentId -> active allocation
  const [q, setQ] = useState("");
  const [allocated, setAllocated] = useState("");
  const [idStatus, setIdStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [assign, setAssign] = useState(null); // student being allocated
  const [freeRooms, setFreeRooms] = useState([]);
  const [roomId, setRoomId] = useState("");

  const load = useCallback(async () => {
    try {
      const params = {};
      if (q) params.q = q;
      if (allocated) params.allocated = allocated;
      if (idStatus) params.idStatus = idStatus;
      const [s, a] = await Promise.all([
        api.get("/students", { params }),
        api.get("/allocations", { params: { status: "active" } }),
      ]);
      setStudents(s.data.students);
      setAllocs(Object.fromEntries(a.data.allocations.map((x) => [x.student?._id, x])));
    } catch (e) { toast.error(errMsg(e)); }
    finally { setLoading(false); }
  }, [q, allocated, idStatus]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Student ID", "Name", "Email", "Phone", "Course", "Year", "Room", "ID status", "Account"],
      ...students.map((s) => [s.studentId, s.name, s.email, s.phone, s.course, s.year, s.room ? `${s.room.roomNumber} (Block ${s.room.block})` : "", s.idDocument?.verified ? "verified" : s.idDocument?.uploaded ? "pending" : "missing", s.isActive ? "active" : "inactive"])];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "students.csv" }).click();
    URL.revokeObjectURL(url);
  };
  const openEdit = (s) => { setForm({ ...blank, ...s, password: "", year: s.year || "" }); setEditing(s); };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, year: form.year ? Number(form.year) : undefined };
    if (!payload.password) delete payload.password;
    try {
      if (editing._id) {
        delete payload.password; // password is not changed from here
        await api.put(`/students/${editing._id}`, payload);
        toast.success("Student updated");
      } else {
        const r = await api.post("/students", payload);
        toast.success(r.data.message);
      }
      setEditing(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async (s) => {
    if (!confirm(`Delete ${s.name}? Their bed will be freed.`)) return;
    try { await api.delete(`/students/${s._id}`); toast.success("Student deleted"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  const openAssign = async (s) => {
    try {
      const r = await api.get("/rooms", { params: { status: "available" } });
      setFreeRooms(r.data.rooms);
      setRoomId(r.data.rooms[0]?._id || "");
      setAssign(s);
    } catch (err) { toast.error(errMsg(err)); }
  };

  const doAssign = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post("/allocations", { studentId: assign._id, roomId });
      toast.success(r.data.message);
      setAssign(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const vacate = async (s) => {
    const a = allocs[s._id];
    if (!a || !confirm(`Vacate ${s.name} from room ${s.room?.roomNumber}?`)) return;
    try { await api.put(`/allocations/${a._id}/vacate`); toast.success("Room vacated"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Students" subtitle={`${students.length} students`}>
        <button className="btn light" onClick={exportCsv} disabled={!students.length}>Export CSV</button>
        <Link className="btn" to="/admin/students/new" style={{ textDecoration: "none" }}>+ New account</Link>
      </PageHead>

      <div className="filters">
        <input placeholder="Search name, email, course, ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={allocated} onChange={(e) => setAllocated(e.target.value)}>
          <option value="">All students</option>
          <option value="true">With a room</option>
          <option value="false">Without a room</option>
        </select>
        <select value={idStatus} onChange={(e) => setIdStatus(e.target.value)}>
          <option value="">Any ID status</option>
          <option value="pending">ID waiting for check</option>
          <option value="verified">ID verified</option>
          <option value="missing">No ID uploaded</option>
        </select>
      </div>

      <div className="table-wrap">
        {loading ? <Empty>Loading…</Empty> : students.length === 0 ? <Empty>No students found.</Empty> : (
          <table>
            <thead><tr><th>Student</th><th>Course</th><th>Room</th><th>ID proof</th><th>Account</th><th /></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s._id}>
                  <td><div className="person"><Avatar user={s} /><div><Link to={`/admin/students/${s._id}`}><strong>{s.name}</strong></Link><span className="sub">{s.studentId} · {s.email}</span></div></div></td>
                  <td>{s.course || "—"}{s.year ? <span className="sub">Year {s.year}</span> : null}</td>
                  <td>{s.room ? <><strong>{s.room.roomNumber}</strong><span className="sub">Block {s.room.block}</span></> : <span className="muted">Not allocated</span>}</td>
                  <td><IdStatus doc={s.idDocument} /></td>
                  <td><Badge value={s.isActive ? "active" : "inactive"} /></td>
                  <td className="actions">
                    {s.room
                      ? <button className="btn small light" onClick={() => vacate(s)}>Vacate</button>
                      : <button className="btn small success" onClick={() => openAssign(s)}>Allocate room</button>}
                    <button className="btn small light" onClick={() => openEdit(s)}>Edit</button>
                    <button className="btn small danger" onClick={() => remove(s)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <Modal title={editing._id ? "Edit student" : "Add student"} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <div className="field"><label>Full name</label><input required value={form.name} onChange={set("name")} /></div>
            <div className="field"><label>Email</label><input type="email" required value={form.email} onChange={set("email")} /></div>
            {!editing._id && (
              <div className="field"><label>Password (blank = Student@123)</label><input type="password" minLength={6} value={form.password} onChange={set("password")} /></div>
            )}
            <div className="field-row">
              <div className="field"><label>Phone</label><input value={form.phone || ""} onChange={set("phone")} /></div>
              <div className="field"><label>Year</label>
                <select value={form.year} onChange={set("year")}><option value="">—</option>{[1, 2, 3, 4].map((y) => <option key={y}>{y}</option>)}</select>
              </div>
            </div>
            <div className="field"><label>Course</label><input value={form.course || ""} onChange={set("course")} /></div>
            <div className="field-row">
              <div className="field"><label>Guardian name</label><input value={form.guardianName || ""} onChange={set("guardianName")} /></div>
              <div className="field"><label>Guardian phone</label><input value={form.guardianPhone || ""} onChange={set("guardianPhone")} /></div>
            </div>
            <div className="field"><label>Address</label><textarea value={form.address || ""} onChange={set("address")} /></div>
            {editing._id && (
              <div className="field"><label>Account status</label>
                <select value={String(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.value === "true" })}>
                  <option value="true">Active</option><option value="false">Deactivated (cannot log in)</option>
                </select>
              </div>
            )}
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </Modal>
      )}

      {assign && (
        <Modal title={`Allocate room to ${assign.name}`} onClose={() => setAssign(null)} width={440}>
          {freeRooms.length === 0 ? <Empty>No rooms with free beds. Add a room first.</Empty> : (
            <form onSubmit={doAssign}>
              <div className="field"><label>Choose a room</label>
                <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  {freeRooms.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.roomNumber} · Block {r.block} · {r.type} · {r.availableBeds} bed(s) free
                    </option>
                  ))}
                </select>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn ghost" onClick={() => setAssign(null)}>Cancel</button>
                <button className="btn">Allocate</button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
