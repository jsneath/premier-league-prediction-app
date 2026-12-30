import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let timer;

    const loadUser = (attempt) => {
      api
        .get("/api/auth/me")
        .then((res) => {
          if (cancelled) return;
          setUser(res.data);
          setLoading(false);
        })
        .catch((err) => {
          if (cancelled) return;
          const status = err.response?.status;
          // Only a rejected session or a deleted account signs you out.
          if (status === 401 || status === 404) {
            localStorage.removeItem("token");
            setToken(null);
            setUser(null);
            setLoading(false);
            return;
          }
          // Server waking up or a dropped connection: keep the session and
          // retry for about a minute.
          if (attempt < 12) {
            timer = setTimeout(() => loadUser(attempt + 1), 5000);
          } else {
            setLoading(false);
          }
        });
    };

    loadUser(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token]);

  const login = async (username, password) => {
    const res = await api.post("/api/auth/login", { username, password });
    const newToken = res.data.token;
    localStorage.setItem("token", newToken);
    setToken(newToken);
  };

  const register = async (username, email, password) => {
    const res = await api.post("/api/auth/register", {
      username,
      email,
      password,
    });
    const newToken = res.data.token;
    localStorage.setItem("token", newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  // Used by the account page after saving profile details
  const updateUser = (updated) => setUser(updated);

  // Used after changing password — the server issues a fresh token so the
  // current session carries on working
  const replaceToken = (newToken) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, updateUser, replaceToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
