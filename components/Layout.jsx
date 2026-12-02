import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV = {
  admin: [
    ["/admin", "Dashboard", true],
    ["/admin/rooms", "Rooms"],
    ["/admin/students", "Students"],
    ["/admin/complaints", "Complaints"],
    ["/admin/payments", "Payments"],
    ["/admin/notices", "Notices"],
    ["/admin/profile", "Profile"],
  ],
  student: [
    ["/student", "My Room", true],
    ["/student/complaints", "Complaints"],
    ["/student/payments", "Fees"],
    ["/student/profile", "Profile"],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">H</span>
          <div>
            <div className="brand-name">Hostel HMS</div>
            <div className="brand-role">{user.role === "admin" ? "Warden panel" : "Student portal"}</div>
          </div>
        </div>
        <nav>
          {NAV[user.role].map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "active" : "")}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <button className="btn ghost full" onClick={() => { logout(); navigate("/login"); }}>
            Log out
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
