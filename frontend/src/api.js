import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("hms_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expires / is rejected anywhere, send the user back to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.includes("/auth/login") || err.config?.url?.includes("/auth/register");
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem("hms_token");
      if (window.location.pathname !== "/login") window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

const BASE = api.defaults.baseURL.replace(/\/$/, "");
// Profile photos are public files served by the API
export const photoUrl = (name) => (name ? `${BASE}/uploads/photos/${name}` : "");
// ID scans are private: fetch with the login token, then open the blob
export const openIdDocument = async (userId) => {
  const r = await api.get(`/files/id/${userId}`, { responseType: "blob" });
  const url = URL.createObjectURL(r.data);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
export const toFormData = (obj, files = {}) => {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && fd.append(k, v));
  Object.entries(files).forEach(([k, f]) => f && fd.append(k, f));
  return fd;
};
export const ID_TYPES = { aadhaar: "Aadhaar card", college: "College ID", passport: "Passport", driving: "Driving licence", voter: "Voter ID", other: "Other" };

export const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
export const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");

export default api;
