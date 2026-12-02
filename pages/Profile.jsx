import { useEffect, useState } from "react";
import api, { errMsg } from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageHead } from "../components/ui";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({});
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });

  useEffect(() => {
    setForm({
      name: user.name || "", phone: user.phone || "", course: user.course || "", year: user.year || "",
      guardianName: user.guardianName || "", guardianPhone: user.guardianPhone || "", address: user.address || "",
    });
  }, [user]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isStudent = user.role === "student";

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/me", { ...form, year: form.year ? Number(form.year) : undefined });
      await refreshUser();
      toast.success("Profile updated");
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
      <PageHead title="Profile" subtitle={user.email} />
      <div className="grid cols-2">
        <form className="card" onSubmit={save}>
          <h2>Personal details</h2>
          <div className="field"><label>Name</label><input required value={form.name || ""} onChange={set("name")} /></div>
          <div className="field"><label>Phone</label><input value={form.phone || ""} onChange={set("phone")} /></div>
          {isStudent && (
            <>
              <div className="field-row">
                <div className="field"><label>Course</label><input value={form.course || ""} onChange={set("course")} /></div>
                <div className="field"><label>Year</label><input type="number" min="1" max="8" value={form.year || ""} onChange={set("year")} /></div>
              </div>
              <div className="field-row">
                <div className="field"><label>Guardian name</label><input value={form.guardianName || ""} onChange={set("guardianName")} /></div>
                <div className="field"><label>Guardian phone</label><input value={form.guardianPhone || ""} onChange={set("guardianPhone")} /></div>
              </div>
              <div className="field"><label>Address</label><textarea value={form.address || ""} onChange={set("address")} /></div>
            </>
          )}
          <button className="btn">Save changes</button>
        </form>

        <form className="card" onSubmit={changePw}>
          <h2>Change password</h2>
          <div className="field"><label>Current password</label><input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div className="field"><label>New password</label><input type="password" minLength={6} required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <button className="btn">Update password</button>
        </form>
      </div>
    </>
  );
}
