// Personal details shared by the sign-up wizard, the admin "new account" page and the profile page.
export const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function StudentFields({ form, set, showName = false }) {
  return (
    <>
      {showName && <div className="field"><label>Full name</label><input required value={form.name} onChange={set("name")} /></div>}
      <div className="field-row">
        <div className="field"><label>Phone</label><input inputMode="tel" value={form.phone || ""} onChange={set("phone")} placeholder="10-digit mobile" /></div>
        <div className="field"><label>Gender</label>
          <select value={form.gender || ""} onChange={set("gender")}>
            <option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field"><label>Date of birth</label><input type="date" value={form.dateOfBirth || ""} onChange={set("dateOfBirth")} /></div>
        <div className="field"><label>Blood group</label>
          <select value={form.bloodGroup || ""} onChange={set("bloodGroup")}><option value="">—</option>{BLOOD.map((b) => <option key={b}>{b}</option>)}</select>
        </div>
      </div>
      <div className="field-row">
        <div className="field"><label>Course</label><input placeholder="e.g. B.E. CSE" value={form.course || ""} onChange={set("course")} /></div>
        <div className="field"><label>Year</label>
          <select value={form.year || ""} onChange={set("year")}><option value="">—</option>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y}</option>)}</select>
        </div>
      </div>
      <div className="field-row">
        <div className="field"><label>Guardian name</label><input value={form.guardianName || ""} onChange={set("guardianName")} /></div>
        <div className="field"><label>Guardian phone</label><input inputMode="tel" value={form.guardianPhone || ""} onChange={set("guardianPhone")} /></div>
      </div>
      <div className="field"><label>Home address</label><textarea value={form.address || ""} onChange={set("address")} /></div>
    </>
  );
}

// "2004-05-17T00:00:00.000Z" -> "2004-05-17" for <input type="date">
export const dateInput = (d) => (d ? String(d).slice(0, 10) : "");
