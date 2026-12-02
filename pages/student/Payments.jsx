import { useCallback, useEffect, useState } from "react";
import api, { errMsg, fmtDate, money } from "../../api";
import { useToast } from "../../context/ToastContext";
import Modal from "../../components/Modal";
import { Badge, Empty, PageHead, StatCard } from "../../components/ui";

export default function Payments() {
  const toast = useToast();
  const [data, setData] = useState({ payments: [], totalPaid: 0, totalPending: 0 });
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(null);
  const [method, setMethod] = useState("upi");

  const load = useCallback(() => {
    api.get("/payments").then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const pay = async (e) => {
    e.preventDefault();
    try {
      const r = await api.put(`/payments/${paying._id}/pay`, { method });
      toast.success(`Paid. Receipt ${r.data.payment.receiptNo}`);
      setPaying(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Fees" subtitle="Your hostel fee records" />
      <div className="grid cols-4" style={{ marginBottom: 16 }}>
        <StatCard label="Pending" value={money(data.totalPending)} tone={data.totalPending ? "warn" : "good"} />
        <StatCard label="Paid" value={money(data.totalPaid)} tone="good" />
      </div>

      <div className="table-wrap">
        {loading ? <Empty>Loading…</Empty> : data.payments.length === 0 ? <Empty>No fee records yet.</Empty> : (
          <table>
            <thead><tr><th>For</th><th>Amount</th><th>Status</th><th>Receipt</th><th /></tr></thead>
            <tbody>
              {data.payments.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.description}</strong><span className="sub">{p.month}</span></td>
                  <td>{money(p.amount)}</td>
                  <td><Badge value={p.status} /></td>
                  <td>{p.receiptNo ? <>{p.receiptNo}<span className="sub">{fmtDate(p.paidOn)} · {p.method}</span></> : "—"}</td>
                  <td className="actions">
                    {p.status === "pending" && <button className="btn small" onClick={() => setPaying(p)}>Pay now</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {paying && (
        <Modal title={`Pay ${money(paying.amount)}`} onClose={() => setPaying(null)} width={400}>
          <p className="muted" style={{ marginBottom: 14 }}>
            This records the payment in the system (demo — no real payment gateway is connected).
          </p>
          <form onSubmit={pay}>
            <div className="field"><label>Payment method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="upi">UPI</option><option value="card">Card</option><option value="bank">Bank transfer</option><option value="cash">Cash</option>
              </select>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setPaying(null)}>Cancel</button>
              <button className="btn">Confirm payment</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
