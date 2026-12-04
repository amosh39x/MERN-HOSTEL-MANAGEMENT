import { useCallback, useEffect, useState } from "react";
import api, { errMsg, money } from "../../api";
import { useToast } from "../../context/ToastContext";
import Modal from "../../components/Modal";
import { Badge, Empty, PageHead } from "../../components/ui";

const blank = { roomNumber: "", block: "", floor: 0, type: "double", capacity: 2, pricePerMonth: 4500, amenities: "WiFi, Fan" };
const CAP = { single: 1, double: 2, triple: 3, dorm: 6 };

export default function Rooms() {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: "", block: "", type: "", status: "" });
  const [editing, setEditing] = useState(null); // null | {} (new) | room
  const [form, setForm] = useState(blank);

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get("/rooms", { params })
      .then((r) => setRooms(r.data.rooms))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(blank); setEditing({}); };
  const openEdit = (r) => {
    setForm({ ...r, amenities: (r.amenities || []).join(", ") });
    setEditing(r);
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onType = (e) => {
    const type = e.target.value;
    setForm({ ...form, type, capacity: CAP[type] });
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      roomNumber: form.roomNumber, block: form.block, type: form.type,
      floor: Number(form.floor), capacity: Number(form.capacity), pricePerMonth: Number(form.pricePerMonth),
      amenities: String(form.amenities).split(",").map((a) => a.trim()).filter(Boolean),
    };
    try {
      if (editing._id) await api.put(`/rooms/${editing._id}`, payload);
      else await api.post("/rooms", payload);
      toast.success(editing._id ? "Room updated" : "Room created");
      setEditing(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async (r) => {
    if (!confirm(`Delete room ${r.roomNumber}?`)) return;
    try { await api.delete(`/rooms/${r._id}`); toast.success("Room deleted"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  const f = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <>
      <PageHead title="Rooms" subtitle={`${rooms.length} rooms`}>
        <button className="btn" onClick={openNew}>+ Add room</button>
      </PageHead>

      <div className="filters">
        <input placeholder="Search room no." value={filters.q} onChange={f("q")} />
        <input placeholder="Block (e.g. A)" value={filters.block} onChange={f("block")} />
        <select value={filters.type} onChange={f("type")}>
          <option value="">All types</option>
          {Object.keys(CAP).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status} onChange={f("status")}>
          <option value="">All status</option>
          <option value="available">Has free beds</option>
          <option value="vacant">Vacant</option>
          <option value="partial">Partly filled</option>
          <option value="full">Full</option>
        </select>
      </div>

      <div className="table-wrap">
        {loading ? <Empty>Loading…</Empty> : rooms.length === 0 ? <Empty>No rooms match.</Empty> : (
          <table>
            <thead><tr><th>Room</th><th>Type</th><th>Occupancy</th><th>Rent / month</th><th>Occupants</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r._id}>
                  <td><strong>{r.roomNumber}</strong><span className="sub">Block {r.block} · Floor {r.floor}</span></td>
                  <td style={{ textTransform: "capitalize" }}>{r.type}</td>
                  <td>{r.occupants.length} / {r.capacity}</td>
                  <td>{money(r.pricePerMonth)}</td>
                  <td>{r.occupants.length ? r.occupants.map((o) => o.name).join(", ") : <span className="muted">—</span>}</td>
                  <td><Badge value={r.status} /></td>
                  <td className="actions">
                    <button className="btn small light" onClick={() => openEdit(r)}>Edit</button>
                    <button className="btn small danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <Modal title={editing._id ? `Edit room ${editing.roomNumber}` : "Add room"} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <div className="field-row">
              <div className="field"><label>Room number</label><input required value={form.roomNumber} onChange={set("roomNumber")} /></div>
              <div className="field"><label>Block</label><input required value={form.block} onChange={set("block")} /></div>
            </div>
            <div className="field-row">
              <div className="field"><label>Floor</label><input type="number" min="0" value={form.floor} onChange={set("floor")} /></div>
              <div className="field"><label>Type</label>
                <select value={form.type} onChange={onType}>{Object.keys(CAP).map((t) => <option key={t} value={t}>{t}</option>)}</select>
              </div>
            </div>
            <div className="field-row">
              <div className="field"><label>Capacity (beds)</label><input type="number" min="1" required value={form.capacity} onChange={set("capacity")} /></div>
              <div className="field"><label>Rent per month (₹)</label><input type="number" min="0" required value={form.pricePerMonth} onChange={set("pricePerMonth")} /></div>
            </div>
            <div className="field"><label>Amenities (comma separated)</label><input value={form.amenities} onChange={set("amenities")} /></div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
