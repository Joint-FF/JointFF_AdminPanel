import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FiUser, FiLock, FiLogIn } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";

export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) {
      toast.error("Please fill all fields");
      return;
    }
    setLoading(true);
    try {
      const res = await api.login(form.username, form.password);
      if (res?.success) {
        login(res.user || { name: form.username, role: "Administrator" });
        toast.success("Welcome back!");
        navigate("/dashboard");
      } else {
        toast.error(res?.message || "Invalid credentials");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-brand-50 via-white to-ocean-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-600 to-ocean-600 text-white flex items-center justify-center text-xl font-bold shadow-soft">
            FW
          </div>
          <h1 className="mt-4 text-2xl font-bold text-gray-800">
            Family Welfare Fund
          </h1>
          <p className="text-sm text-gray-500">Sign in to access the admin panel</p>
        </div>

        <form onSubmit={onSubmit} className="card space-y-4">
          <div>
            <label className="label">Username</label>
            <div className="relative">
              <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                name="username"
                value={form.username}
                onChange={onChange}
                placeholder="admin"
                className="input pl-10"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="label">Password</label>
            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={onChange}
                placeholder="••••••••"
                className="input pl-10"
                autoComplete="current-password"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            <FiLogIn />
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="text-xs text-center text-gray-400">
            Protected admin access. Unauthorized use is prohibited.
          </p>
        </form>
      </div>
    </div>
  );
}
