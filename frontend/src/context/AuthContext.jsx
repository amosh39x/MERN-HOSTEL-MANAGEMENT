import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session from saved token on page load
  useEffect(() => {
    const token = localStorage.getItem("hms_token");
    if (!token) return setLoading(false);
    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem("hms_token"))
      .finally(() => setLoading(false));
  }, []);

  // Save the token, then load the full profile (login only returns a short summary)
  const handleAuth = async (data) => {
    localStorage.setItem("hms_token", data.token);
    const me = (await api.get("/auth/me")).data.user;
    setUser(me);
    return me;
  };

  const login = async (email, password) => handleAuth((await api.post("/auth/login", { email, password })).data);
  // (register below works the same way)
  // `form` may be a FormData (with photo / ID files) or a plain object
  const register = async (form) => handleAuth((await api.post("/auth/register", form)).data);
  const logout = () => {
    localStorage.removeItem("hms_token");
    setUser(null);
  };
  const refreshUser = async () => setUser((await api.get("/auth/me")).data.user);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
