import React, { useCallback, useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { initTheme } from "./utils/theme";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import AddMember from "./pages/AddMember";
import AddPayment from "./pages/AddPayment";
import Receipt from "./pages/Receipt";
import ReceiptApp from "./pages/ReceiptApp";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import ReportsApp from "./pages/ReportsApp";
import { isNative } from "./utils/native";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AppSplash from "./components/AppSplash";

export default function App() {
  useEffect(() => {
    initTheme();
  }, []);
  // Phone app: the animated splash, once per launch.
  const [splash, setSplash] = useState(isNative);
  const endSplash = useCallback(() => setSplash(false), []);

  return (
    <>
    {splash && <AppSplash onDone={endSplash} />}
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/members" element={<Members />} />
        <Route path="/members/add" element={<AddMember />} />
        <Route path="/members/edit/:memberId" element={<AddMember />} />
        <Route path="/payments/add" element={<AddPayment />} />
        <Route path="/payments/edit" element={<AddPayment />} />
        <Route path="/payments/edit/:receiptNo" element={<AddPayment />} />
        <Route path="/receipt" element={isNative() ? <ReceiptApp /> : <Receipt />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/reports" element={isNative() ? <ReportsApp /> : <Reports />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </>
  );
}
