import { useCallback, useEffect, useState } from "react";
import api, { errMsg, fmtDate, money } from "../../api";
import { useToast } from "../../context/ToastContext";
import Modal from "../../components/Modal";
import { Badge, Empty, PageHead, StatCard } from "../../components/ui";

const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function Payments() {
  const toast = useToast();
  const [data, setData] = useState({ payments: [], totalPaid: 0, totalPending: 0 });
  const [students, setStudents] = useState([]);
  const [filters, setFilters] = useState({ status: "", month: "" });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // "fee" | "bulk" | {pay: payment}
  const [fee, setFee] = useState({ studentId: "", amount: "", month: thisMonth(), description: "Hostel fee" });
  const [bulk, setBulk] = useState({ month: thisMonth(), description: "Hostel fee" });
  const [method, setMethod] = useState("cash");

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get("/payments", { params })
      .then((r) => setData(r.data))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get("/students").then((r) => setStudents(r.data.students)).catch(() => {}); }, []);

  const raise = async (e) => {
    e.preventDefault();
    try {
      await api.post("/payments", { ...fee, amount: Number(fee.amount) });
      toast.success("Fee raised");
      setModal(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const raiseBulk = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post("/payments/bulk", bulk);
      toast.success(r.data.message);
      setModal(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const pay = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/payments/${modal.pay._id}/pay`, { method });
      toast.success("Marked as paid");
      setModal(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async (p) => {
    if (!confirm("Delete this fee record?")) return;
    try { await api.delete(`/payments/${p._id}`); toast.success("Deleted"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  const onStudent = (id) => setFee({ ...fee, studentId: id });

  return (
    <>
      <PageHead title="Payments" subtitle="Fee records for all students">
        <button className="btn light" onClick={() => setModal("bulk")}>Raise fees for all</button>
        <button className="btn" onClick={() => setModal("fee")}>+ Raise fee</button>
      </PageHead>

      <div className="grid cols-4" style={{ marginBottom: 16 }}>
        <StatCard label="Collected" value={money(data.totalPaid)} tone="good" />
        <StatCard label="Pending" value={money(data.totalPending)} tone={data.totalPending ? "warn" : ""} />
      </div>

      <div className="filters">
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All</option><option value="pending">Pending</option><option value="paid">Paid</option>
        </select>
        <input type="month" value={filters.month} onChange={(e) => setFilters({ ...filters, month: e.target.value })} />
      </div>

      <div className="table-wrap">
        {loading ? <Empty>Loading…</Empty> : data.payments.length === 0 ? <Empty>No fee records.</Empty> : (
          <table>
            <thead><tr><th>Student</th><th>For</th><th>Amount</th><th>Status</th><th>Paid on</th><th /></tr></thead>
            <tbody>
              {data.payments.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.student?.name || "—"}</strong><span className="sub">{p.student?.email}</span></td>
                  <td>{p.description}<span className="sub">{p.month}</span></td>
                  <td>{money(p.amount)}</td>
                  <td><Badge value={p.status} /></td>
                  <td>{fmtDate(p.paidOn)}{p.receiptNo && <span className="sub">{p.receiptNo} · {p.method}</span>}</td>
                  <td className="actions">
                    {p.status === "pending" && <button className="btn small success" onClick={() => { setMethod("cash"); setModal({ pay: p }); }}>Mark paid</button>}
                    <button className="btn small danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal === "fee" && (
        <Modal title="Raise a fee" onClose={() => setModal(null)} width={460}>
          <form onSubmit={raise}>
            <div className="field"><label>Student</label>
              <select required value={fee.studentId} onChange={(e) => onStudent(e.target.value)}>
                <option value="">Select student…</option>
                {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.email})</option>)}
              </select>
            </div>
            <div className="field-row">
              <div className="field"><label>Amount (₹)</label><input type="number" min="0" required value={fee.amount} onChange={(e) => setFee({ ...fee, amount: e.target.value })} /></div>
              <div className="field"><label>Month</label><input type="month" required value={fee.month} onChange={(e) => setFee({ ...fee, month: e.target.value })} /></div>
            </div>
            <div className="field"><label>Description</label><input value={fee.description} onChange={(e) => setFee({ ...fee, description: e.target.value })} /></div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn">Raise fee</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "bulk" && (
        <Modal title="Raise fees for all allocated students" onClose={() => setModal(null)} width={460}>
          <p className="muted" style={{ marginBottom: 14 }}>Each student is charged their room's monthly rent. Students who already have this fee are skipped.</p>
          <form onSubmit={raiseBulk}>
            <div className="field"><label>Month</label><input type="month" required value={bulk.month} onChange={(e) => setBulk({ ...bulk, month: e.target.value })} /></div>
            <div className="field"><label>Description</label><input value={bulk.description} onChange={(e) => setBulk({ ...bulk, description: e.target.value })} /></div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn">Raise fees</button>
            </div>
          </form>
        </Modal>
      )}

      {modal?.pay && (
        <Modal title={`Record payment · ${money(modal.pay.amount)}`} onClose={() => setModal(null)} width={400}>
          <form onSubmit={pay}>
            <div className="field"><label>Payment method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank">Bank transfer</option>
              </select>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn">Confirm</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
