import React, { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api, { AUTH_REQUIRED_EVENT } from "../api/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("fwf_user");
    if (stored) {
      try {
        const saved = JSON.parse(stored);
        // Sign-ins saved before the backend required a token can't load any
        // data, so start from the login page.
        if (saved?.token || api.isDemoMode()) setUser(saved);
        else logout();
      } catch {
        logout();
      }
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("fwf_user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("fwf_user");
    // Don't leave the Dashboard's saved figures on a signed-out device.
    localStorage.removeItem("dashboard:cache:v1");
  };

  // The backend refused our sign-in (expired, or the password was changed).
  useEffect(() => {
    const onAuthRequired = () => {
      logout();
      toast.error("Please sign in again.", { id: "auth-required" });
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, onAuthRequired);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, onAuthRequired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
