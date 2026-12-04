import { useCallback, useEffect, useState } from "react";
import api, { errMsg, fmtDate } from "../../api";
import { useToast } from "../../context/ToastContext";
import Modal from "../../components/Modal";
import { Badge, Empty, PageHead } from "../../components/ui";

export default function Complaints() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ status: "open", adminResponse: "" });

  const load = useCallback(() => {
    api.get("/complaints", { params: status ? { status } : {} })
      .then((r) => setItems(r.data.complaints))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => { load(); }, [load]);

  const open = (c) => { setSel(c); setForm({ status: c.status, adminResponse: c.adminResponse || "" }); };

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/complaints/${sel._id}`, form);
      toast.success("Complaint updated");
      setSel(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async (c) => {
    if (!confirm("Delete this complaint?")) return;
    try { await api.delete(`/complaints/${c._id}`); toast.success("Deleted"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Complaints" subtitle={`${items.length} shown`} />
      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in-progress">In progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div className="table-wrap">
        {loading ? <Empty>Loading…</Empty> : items.length === 0 ? <Empty>No complaints 🎉</Empty> : (
          <table>
            <thead><tr><th>Complaint</th><th>Student</th><th>Category</th><th>Filed</th><th>Status</th><th /></tr></thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id}>
                  <td style={{ maxWidth: 340 }}><strong>{c.title}</strong><span className="sub">{c.description}</span></td>
                  <td>{c.student?.name || "—"}<span className="sub">{c.student?.email}</span></td>
                  <td style={{ textTransform: "capitalize" }}>{c.category}</td>
                  <td>{fmtDate(c.createdAt)}</td>
                  <td><Badge value={c.status} /></td>
                  <td className="actions">
                    <button className="btn small light" onClick={() => open(c)}>Respond</button>
                    <button className="btn small danger" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {sel && (
        <Modal title="Respond to complaint" onClose={() => setSel(null)}>
          <p><strong>{sel.title}</strong></p>
          <p className="muted" style={{ margin: "4px 0 16px" }}>{sel.description}</p>
          <form onSubmit={save}>
            <div className="field"><label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="open">Open</option><option value="in-progress">In progress</option><option value="resolved">Resolved</option>
              </select>
            </div>
            <div className="field"><label>Response to student</label>
              <textarea value={form.adminResponse} onChange={(e) => setForm({ ...form, adminResponse: e.target.value })} />
            </div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setSel(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
