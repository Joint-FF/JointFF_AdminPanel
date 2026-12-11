import axios from "axios";
import { demo } from "./demoData";

export const API_URL = "https://script.google.com/macros/s/AKfycbxygElkOXIvAMRjAHWcqth0y_1R5VoVbS-iHLTVRVGYhAeBCdZXfEP-n7drcaTOLdbpAw/exec";

// Sent when the backend refuses a request because the sign-in is missing or
// has expired. AuthContext listens for it and returns to the login page.
export const AUTH_REQUIRED_EVENT = "fwf:auth-required";

// The signed pass the backend gave us at login.
const authToken = () => {
  try {
    return JSON.parse(localStorage.getItem("fwf_user") || "{}")?.token || "";
  } catch {
    return "";
  }
};

const isDemoMode = () =>
  !API_URL ||
  API_URL === "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL" ||
  !/^https?:\/\//.test(API_URL);

const client = axios.create({
  headers: { "Content-Type": "text/plain;charset=utf-8" },
  timeout: 30000,
});

async function callApi(action, payload = {}) {
  if (isDemoMode()) {
    if (typeof demo[action] === "function") {
      // simulate latency for nicer UX
      await new Promise((r) => setTimeout(r, 200));
      return demo[action](payload);
    }
    return { success: false, message: `Demo: action "${action}" not implemented` };
  }
  try {
    const request = { action, ...payload };
    if (action !== "login") request.token = authToken();
    const res = await client.post(API_URL, JSON.stringify(request));
    // Ignore a late refusal of an old token after signing in again.
    if (res.data?.code === "AUTH_REQUIRED" && request.token === authToken()) {
      window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
    }
    return res.data;
  } catch (err) {
    console.error(`API ${action} failed:`, err);
    return { success: false, message: err.message || "Network error" };
  }
}
const isUnknownActionError = (res) =>
  !res?.success &&
  /unknown action|not implemented|invalid action/i.test(String(res?.message || ""));

async function callWithFallback(candidates = []) {
  for (let i = 0; i < candidates.length; i += 1) {
    const item = candidates[i];
    const action = typeof item === "string" ? item : item.action;
    const payload =
      typeof item === "string" ? {} : item?.payload ? item.payload : {};
    const res = await callApi(action, payload);
    if (!isUnknownActionError(res) || i === candidates.length - 1) {
      return res;
    }
  }
  return { success: false, message: "Action failed" };
}

const norm = (k) => String(k || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const pick = (obj, keys = []) => {
  const entries = Object.entries(obj || {});
  for (const wanted of keys) {
    const nWanted = norm(wanted);
    const found = entries.find(([k]) => norm(k) === nWanted);
    if (found) return found[1];
  }
  return undefined;
};

const normalizeMember = (m = {}) => ({
  memberId: pick(m, ["memberId", "member_id", "id"]) || "",
  name: pick(m, ["name", "memberName"]) || "",
  fatherName: pick(m, ["fatherName", "fathername", "father_name", "father"]) || "",
  mobile: pick(m, ["mobile", "phone", "mobileNo", "mobileNumber"]) || "",
  familyGroup: pick(m, ["familyGroup", "family_group", "group"]) || "",
  address: pick(m, ["address"]) || "",
  monthlyAmount: pick(m, [
    "monthlyAmount",
    "monthly_amount",
    "monthly",
    "amount",
    "selectedAmount",
  ]) ?? "",
  joiningDate: pick(m, ["joiningDate", "joining_date", "joinDate"]) || "",
  status: pick(m, ["status"]) || "Active",
});

const toMemberPayload = (m = {}) => {
  const x = normalizeMember(m);
  return {
    memberId: x.memberId,
    name: x.name,
    fatherName: x.fatherName,
    mobile: x.mobile,
    familyGroup: x.familyGroup,
    address: x.address,
    monthlyAmount: x.monthlyAmount,
    joiningDate: x.joiningDate,
    status: x.status,
  };
};

const normalizePayment = (p = {}) => ({
  receiptNo: pick(p, ["receiptNo", "receipt_no", "receipt", "id"]) || "",
  date: pick(p, ["date", "paymentDate", "payment_date"]) || "",
  month: pick(p, ["month"]) || "",
  memberId: pick(p, ["memberId", "member_id", "id"]) || "",
  memberName: pick(p, ["memberName", "member_name", "name"]) || "",
  dueAmount: pick(p, ["dueAmount", "due_amount", "monthlyAmount", "amount"]) ?? "",
  receivedAmount: pick(p, ["receivedAmount", "received_amount", "received"]) ?? "",
  pendingAmount: pick(p, ["pendingAmount", "pending_amount", "pending"]) ?? "",
  paymentMethod: pick(p, ["paymentMethod", "payment_method", "method"]) || "Cash",
  receivedBy: pick(p, ["receivedBy", "received_by", "collector"]) || "Admin",
  status: pick(p, ["status"]) || "Paid",
  notes: pick(p, ["notes", "note"]) || "",
});

const toPaymentPayload = (p = {}) => {
  const x = normalizePayment(p);
  return {
    receiptNo: x.receiptNo,
    date: x.date,
    month: x.month,
    memberId: x.memberId,
    memberName: x.memberName,
    dueAmount: x.dueAmount,
    receivedAmount: x.receivedAmount,
    pendingAmount: x.pendingAmount,
    paymentMethod: x.paymentMethod,
    receivedBy: x.receivedBy,
    status: x.status,
    notes: x.notes,
  };
};

const normalizeNotification = (n = {}) => ({
  id: pick(n, ["id", "notificationId"]) || "",
  date: pick(n, ["date", "createdAt", "timestamp"]) || "",
  title: pick(n, ["title", "subject"]) || "",
  message: pick(n, ["message", "body", "text"]) || "",
  type: String(pick(n, ["type"]) || "general").toLowerCase() === "personal"
    ? "personal" : "general",
  memberId: pick(n, ["memberId", "member_id"]) || "",
  memberName: pick(n, ["memberName", "member_name", "name"]) || "",
  createdBy: pick(n, ["createdBy", "created_by", "by"]) || "Admin",
  read: /^(yes|true|1|read)$/i.test(String(pick(n, ["read", "isRead"]) || "")),
});

export const api = {
  login: (username, password) => callApi("login", { username, password }),
  getDashboard: () => callApi("getDashboard"),
  addMember: (member) => callApi("addMember", { member: toMemberPayload(member) }),
  updateMember: (member) =>
    callWithFallback([
      { action: "updateMember", payload: { member: toMemberPayload(member) } },
      { action: "editMember", payload: { member: toMemberPayload(member) } },
      { action: "update_member", payload: { member: toMemberPayload(member) } },
      { action: "updateMembers", payload: { member: toMemberPayload(member) } },
      { action: "upsertMember", payload: { member: toMemberPayload(member) } },
      { action: "saveMember", payload: { member: toMemberPayload(member) } },
      { action: "updateMember", payload: { ...toMemberPayload(member) } },
      { action: "editMember", payload: { ...toMemberPayload(member) } },
      { action: "update_member", payload: { ...toMemberPayload(member) } },
      { action: "updateMembers", payload: { ...toMemberPayload(member) } },
      { action: "upsertMember", payload: { ...toMemberPayload(member) } },
      { action: "saveMember", payload: { ...toMemberPayload(member) } },
    ]),
  deleteMember: (memberId) =>
    callWithFallback([
      { action: "deleteMember", payload: { memberId } },
      { action: "removeMember", payload: { memberId } },
      { action: "delete_member", payload: { memberId } },
      { action: "deleteMember", payload: { id: memberId } },
      { action: "removeMember", payload: { id: memberId } },
      { action: "delete_member", payload: { id: memberId } },
      { action: "deleteMember", payload: { member: { memberId } } },
    ]),
  getMembers: async () => {
    const res = await callApi("getMembers");
    if (!res?.success || !Array.isArray(res.data)) return res;
    return { ...res, data: res.data.map(normalizeMember) };
  },
  addPayment: (payment) => callApi("addPayment", { payment: toPaymentPayload(payment) }),
  updatePayment: (payment) =>
    callWithFallback([
      { action: "updatePayment", payload: { payment: toPaymentPayload(payment) } },
      { action: "editPayment", payload: { payment: toPaymentPayload(payment) } },
      { action: "update_payment", payload: { payment: toPaymentPayload(payment) } },
      { action: "savePayment", payload: { payment: toPaymentPayload(payment) } },
      { action: "upsertPayment", payload: { payment: toPaymentPayload(payment) } },
      { action: "updatePayment", payload: { ...toPaymentPayload(payment) } },
      { action: "editPayment", payload: { ...toPaymentPayload(payment) } },
      { action: "update_payment", payload: { ...toPaymentPayload(payment) } },
      { action: "savePayment", payload: { ...toPaymentPayload(payment) } },
      { action: "upsertPayment", payload: { ...toPaymentPayload(payment) } },
    ]),
  deletePayment: (receiptNo) =>
    callWithFallback([
      { action: "deletePayment", payload: { receiptNo } },
      { action: "removePayment", payload: { receiptNo } },
      { action: "delete_payment", payload: { receiptNo } },
      { action: "deletePayment", payload: { id: receiptNo } },
      { action: "removePayment", payload: { id: receiptNo } },
      { action: "delete_payment", payload: { id: receiptNo } },
      { action: "deletePayment", payload: { payment: { receiptNo } } },
    ]),
  getPayments: async () => {
    const res = await callApi("getPayments");
    if (!res?.success || !Array.isArray(res.data)) return res;
    return { ...res, data: res.data.map(normalizePayment) };
  },
  addExpense: (expense) => callApi("addExpense", { expense }),
  getExpenses: () => callApi("getExpenses"),
  sendNotification: (notification) =>
    callWithFallback([
      { action: "addNotification", payload: { notification } },
      { action: "sendNotification", payload: { notification } },
      { action: "addNotification", payload: { ...notification } },
    ]),
  getNotifications: async () => {
    const res = await callApi("getNotifications");
    if (!res?.success || !Array.isArray(res.data)) return res;
    return { ...res, data: res.data.map(normalizeNotification) };
  },
  deleteNotification: (id) =>
    callWithFallback([
      { action: "deleteNotification", payload: { id } },
      { action: "removeNotification", payload: { id } },
    ]),
  markNotificationsRead: (id) =>
    callWithFallback([
      { action: "markNotificationsRead", payload: { id } },
      { action: "markNotificationRead", payload: { id } },
    ]),
  isDemoMode,
};

export default api;
