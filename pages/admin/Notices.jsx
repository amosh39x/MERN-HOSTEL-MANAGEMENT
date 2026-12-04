import { useCallback, useEffect, useState } from "react";
import api, { errMsg, fmtDate } from "../../api";
import { useToast } from "../../context/ToastContext";
import { Empty, PageHead } from "../../components/ui";

export default function Notices() {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [form, setForm] = useState({ title: "", message: "" });

  const load = useCallback(() => {
    api.get("/notices").then((r) => setNotices(r.data.notices)).catch((e) => toast.error(errMsg(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

  const post = async (e) => {
    e.preventDefault();
    try {
      await api.post("/notices", form);
      toast.success("Notice posted");
      setForm({ title: "", message: "" });
      load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async (n) => {
    if (!confirm("Delete this notice?")) return;
    try { await api.delete(`/notices/${n._id}`); load(); } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Notices" subtitle="Announcements visible to every student" />
      <div className="grid cols-2">
        <form className="card" onSubmit={post}>
          <h2>Post a notice</h2>
          <div className="field"><label>Title</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="field"><label>Message</label><textarea required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
          <button className="btn">Post notice</button>
        </form>

        <div className="card">
          <h2>Posted notices</h2>
          {notices.length === 0 ? <Empty>No notices yet.</Empty> : notices.map((n) => (
            <div className="notice" key={n._id}>
              <div className="row spread">
                <strong>{n.title}</strong>
                <button className="btn small danger" onClick={() => remove(n)}>Delete</button>
              </div>
              <p>{n.message}</p>
              <span className="sub">{fmtDate(n.createdAt)} · {n.createdBy?.name}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
