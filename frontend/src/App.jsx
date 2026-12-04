import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminRooms from "./pages/admin/Rooms";
import AdminStudents from "./pages/admin/Students";
import NewStudent from "./pages/admin/NewStudent";
import StudentDetail from "./pages/admin/StudentDetail";
import AdminComplaints from "./pages/admin/Complaints";
import AdminPayments from "./pages/admin/Payments";
import AdminNotices from "./pages/admin/Notices";
import StudentHome from "./pages/student/Home";
import StudentComplaints from "./pages/student/Complaints";
import StudentPayments from "./pages/student/Payments";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/admin" element={<ProtectedRoute role="admin"><Layout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="rooms" element={<AdminRooms />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="students/new" element={<NewStudent />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="complaints" element={<AdminComplaints />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="notices" element={<AdminNotices />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="/student" element={<ProtectedRoute role="student"><Layout /></ProtectedRoute>}>
        <Route index element={<StudentHome />} />
        <Route path="complaints" element={<StudentComplaints />} />
        <Route path="payments" element={<StudentPayments />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
