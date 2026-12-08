import { createContext, useContext, useEffect, useState } from "react";
import client from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const abort = new AbortController();
    localStorage.removeItem("civictrack_token"); // Clear legacy pre-cookie JWT if present.
    client.get("/api/auth/me", { signal: abort.signal })
      .then(({ data }) => setUser(data))
      .catch(() => {})
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, []);

  const login = async (email, password) => {
    const { data } = await client.post("/api/auth/login", { email, password });
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password, studyProfile) => {
    const { data } = await client.post("/api/auth/register", { name, email, password, study_profile: studyProfile });
    setUser(data.user);
    return data.user;
  };

  const updateStudyProfile = async (fields) => {
    const { data } = await client.put("/api/auth/study-profile", fields);
    setUser((current) => current?.id === user?.id ? { ...current, study_profile: data } : current);
  };

  const logout = async () => {
    await client.post("/api/auth/logout");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, updateStudyProfile }}>{children}</AuthContext.Provider>;
}

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => useContext(AuthContext);
