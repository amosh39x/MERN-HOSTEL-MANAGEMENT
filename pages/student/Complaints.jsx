import { useCallback, useEffect, useState } from "react";
import api, { errMsg, fmtDate } from "../../api";
import { useToast } from "../../context/ToastContext";
import { Badge, Empty, PageHead } from "../../components/ui";

const CATS = ["maintenance", "electrical", "plumbing", "cleanliness", "food", "security", "other"];

export default function Complaints() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", category: "maintenance" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get("/complaints").then((r) => setItems(r.data.complaints)).catch((e) => toast.error(errMsg(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/complaints", form);
      toast.success("Complaint submitted");
      setForm({ title: "", description: "", category: "maintenance" });
      load();
    } catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  const withdraw = async (c) => {
    if (!confirm("Withdraw this complaint?")) return;
    try { await api.delete(`/complaints/${c._id}`); toast.success("Complaint withdrawn"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Complaints" subtitle="Report an issue and track its progress" />
      <div className="grid cols-2" style={{ alignItems: "start" }}>
        <form className="card" onSubmit={submit}>
          <h2>New complaint</h2>
          <div className="field"><label>Title</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="field"><label>Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field"><label>Describe the problem</label><textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <button className="btn" disabled={busy}>Submit complaint</button>
        </form>

        <div className="card">
          <h2>My complaints</h2>
          {items.length === 0 ? <Empty>You haven't filed any complaints.</Empty> : items.map((c) => (
            <div className="notice" key={c._id}>
              <div className="row spread">
                <strong>{c.title}</strong>
                <Badge value={c.status} />
              </div>
              <p>{c.description}</p>
              {c.adminResponse && <p style={{ marginTop: 6, background: "var(--primary-soft)", padding: "8px 10px", borderRadius: 8 }}><strong>Warden:</strong> {c.adminResponse}</p>}
              <div className="row spread" style={{ marginTop: 6 }}>
                <span className="sub" style={{ textTransform: "capitalize" }}>{c.category} · {fmtDate(c.createdAt)}</span>
                {c.status === "open" && <button className="btn small danger" onClick={() => withdraw(c)}>Withdraw</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
