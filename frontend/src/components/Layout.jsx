import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Avatar } from "./ui";
import ThemeToggle from "./ThemeToggle";

const NAV = {
  admin: [
    ["/admin", "Dashboard", true],
    ["/admin/rooms", "Rooms", true],
    ["/admin/students", "Students", true],
    ["/admin/students/new", "New student account", true],
    ["/admin/complaints", "Complaints"],
    ["/admin/payments", "Payments"],
    ["/admin/notices", "Notices"],
    ["/admin/profile", "Profile"],
  ],
  student: [
    ["/student", "My room", true],
    ["/student/complaints", "Complaints"],
    ["/student/payments", "Fees"],
    ["/student/profile", "Profile & documents"],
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
        <nav aria-label="Sections">
          {NAV[user.role].map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "active" : "")}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <Avatar user={user} size={38} />
            <div>
              <strong>{user.name}</strong>
              <span>{user.studentId || user.email}</span>
            </div>
          </div>
          <div className="sidebar-tools">
            <button className="btn ghost" style={{ color: "#c9d1ea" }} onClick={() => { logout(); navigate("/login"); }}>Log out</button>
            <ThemeToggle />
          </div>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
