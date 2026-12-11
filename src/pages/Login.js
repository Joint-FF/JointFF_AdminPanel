import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FiUser,
  FiLock,
  FiLogIn,
  FiEye,
  FiEyeOff,
  FiShield,
  FiUsers,
  FiTrendingUp,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";

export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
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
        login({
          ...(res.user || { name: form.username, role: "Administrator" }),
          token: res.token,
        });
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
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-brand-50 via-white to-ocean-50">
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-ocean-200/40 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-brand-100/40 blur-3xl" />

      <div className="relative min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-5xl grid md:grid-cols-2 rounded-3xl overflow-hidden shadow-soft bg-white/70 backdrop-blur-sm border border-white/60">
          {/* Brand panel */}
          <div className="relative hidden md:flex flex-col justify-between p-10 text-white bg-gradient-to-br from-brand-600 via-brand-700 to-ocean-700">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,white,transparent_40%),radial-gradient(circle_at_bottom_right,white,transparent_40%)]" />
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center text-lg font-bold tracking-wider ring-1 ring-white/20">
                JFF
              </div>
              <h2 className="mt-8 text-3xl font-bold leading-tight">
                Joint Family Fund
              </h2>
              <p className="mt-3 text-brand-50/90 text-sm leading-relaxed max-w-sm">
                Manage members, contributions and expenses for your family
                welfare fund — all in one secure place.
              </p>
            </div>

            <ul className="relative mt-10 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                  <FiUsers />
                </span>
                <div>
                  <div className="font-semibold">Member Directory</div>
                  <div className="text-brand-50/80">
                    Track every family member and their group.
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                  <FiTrendingUp />
                </span>
                <div>
                  <div className="font-semibold">Smart Reports</div>
                  <div className="text-brand-50/80">
                    See monthly inflow, dues and pending payments at a glance.
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                  <FiShield />
                </span>
                <div>
                  <div className="font-semibold">Secure Access</div>
                  <div className="text-brand-50/80">
                    Role-based admin login keeps your data safe.
                  </div>
                </div>
              </li>
            </ul>

            <p className="relative text-xs text-brand-50/70 mt-10">
              © {new Date().getFullYear()} Joint Family Fund. All rights reserved.
            </p>
          </div>

          {/* Form panel */}
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <div className="md:hidden flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-ocean-600 text-white flex items-center justify-center font-bold shadow-soft">
                JFF
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800 leading-tight">
                  Joint Family Fund
                </h1>
                <p className="text-xs text-gray-500">Admin Panel</p>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
              <p className="text-sm text-gray-500 mt-1">
                Sign in to continue to your dashboard.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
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
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="label mb-0">Password</label>
                  <button
                    type="button"
                    onClick={() => toast("Contact the fund administrator to reset your password.")}
                    className="text-xs font-medium text-brand-700 hover:text-brand-800"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={onChange}
                    placeholder="••••••••"
                    className="input pl-10 pr-10"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-600 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                Keep me signed in on this device
              </label>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-2"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <FiLogIn />
                    Sign In
                  </>
                )}
              </button>

              <div className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3 text-xs text-gray-600 flex items-start gap-2">
                <FiShield className="mt-0.5 text-brand-600 shrink-0" />
                <span>
                  Protected admin access. Unauthorized use is prohibited and may
                  be logged.
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
