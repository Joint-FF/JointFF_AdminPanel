const members = [
  {
    memberId: "MBR-001",
    name: "Asad Ali",
    fatherName: "Mehmood Ali",
    mobile: "+92 300 1112233",
    familyGroup: "Group A",
    address: "House #12, Street 4, Lahore",
    monthlyAmount: 1000,
    joiningDate: "2024-01-15",
    status: "Active",
  },
  {
    memberId: "MBR-002",
    name: "JFF Mustafa",
    fatherName: "Imran Mustafa",
    mobile: "+92 301 2223344",
    familyGroup: "Group B",
    address: "House #45, Block C, Karachi",
    monthlyAmount: 1500,
    joiningDate: "2024-02-10",
    status: "Active",
  },
  {
    memberId: "MBR-003",
    name: "Fatima Sheikh",
    fatherName: "Yousuf Sheikh",
    mobile: "+92 333 4445566",
    familyGroup: "Group A",
    address: "Apartment 8B, Islamabad",
    monthlyAmount: 1000,
    joiningDate: "2024-03-05",
    status: "Inactive",
  },
];

const payments = [
  {
    receiptNo: "RCP-100001",
    date: "2026-04-12",
    month: "April",
    memberId: "MBR-001",
    memberName: "Asad Ali",
    dueAmount: 1000,
    receivedAmount: 1000,
    pendingAmount: 0,
    paymentMethod: "Cash",
    receivedBy: "Admin",
    status: "Paid",
    notes: "",
  },
  {
    receiptNo: "RCP-100002",
    date: "2026-04-15",
    month: "April",
    memberId: "MBR-002",
    memberName: "JFF Mustafa",
    dueAmount: 1500,
    receivedAmount: 1000,
    pendingAmount: 500,
    paymentMethod: "UPI",
    receivedBy: "Admin",
    status: "Partial",
    notes: "Will pay rest next week",
  },
];

const expenses = [
  {
    date: "2026-04-08",
    category: "Medical",
    description: "Medicine support for member family",
    amount: 1200,
    paidTo: "City Pharmacy",
    paymentMethod: "Cash",
  },
  {
    date: "2026-04-20",
    category: "Donation",
    description: "Eid distribution",
    amount: 3000,
    paidTo: "Local Mosque",
    paymentMethod: "Bank Transfer",
  },
];

const notifications = [
  {
    id: "NTF-1000001",
    date: "2026-05-28T09:30:00.000Z",
    title: "Monthly contribution reminder",
    message: "Please submit your contribution for May before the 5th.",
    type: "general",
    memberId: "",
    memberName: "All members",
    createdBy: "Admin",
    read: "No",
  },
  {
    id: "NTF-1000002",
    date: "2026-05-30T14:10:00.000Z",
    title: "Payment received",
    message: "Your April payment has been recorded. Thank you!",
    type: "personal",
    memberId: "MBR-001",
    memberName: "Asad Ali",
    createdBy: "Admin",
    read: "Yes",
  },
];

const dashboard = () => {
  const totalReceived = payments.reduce((s, p) => s + Number(p.receivedAmount || 0), 0);
  const totalPending = payments.reduce((s, p) => s + Number(p.pendingAmount || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  return {
    totalMembers: members.length,
    totalReceived,
    totalPending,
    totalExpenses,
    currentBalance: totalReceived - totalExpenses,
    recentPayments: payments.slice(-5).reverse(),
  };
};

export const demo = {
  login: ({ username, password }) =>
    username && password
      ? { success: true, user: { name: username, role: "Administrator" } }
      : { success: false, message: "Invalid credentials" },
  getDashboard: () => ({ success: true, data: dashboard() }),
  getMembers: () => ({ success: true, data: [...members] }),
  addMember: ({ member }) => {
    members.push(member);
    return { success: true };
  },
  updateMember: ({ member }) => {
    const index = members.findIndex(
      (m) => String(m.memberId) === String(member?.memberId)
    );
    if (index === -1) {
      return { success: false, message: "Member not found" };
    }
    members[index] = { ...members[index], ...member };
    return { success: true };
  },
  deleteMember: ({ memberId }) => {
    const index = members.findIndex((m) => String(m.memberId) === String(memberId));
    if (index === -1) {
      return { success: false, message: "Member not found" };
    }
    members.splice(index, 1);
    return { success: true };
  },
  getPayments: () => ({ success: true, data: [...payments] }),
  addPayment: ({ payment }) => {
    payments.push(payment);
    return { success: true };
  },
  updatePayment: ({ payment }) => {
    const index = payments.findIndex(
      (p) => String(p.receiptNo) === String(payment?.receiptNo)
    );
    if (index === -1) {
      return { success: false, message: "Payment not found" };
    }
    payments[index] = { ...payments[index], ...payment };
    return { success: true };
  },
  deletePayment: ({ receiptNo }) => {
    const index = payments.findIndex(
      (p) => String(p.receiptNo) === String(receiptNo)
    );
    if (index === -1) {
      return { success: false, message: "Payment not found" };
    }
    payments.splice(index, 1);
    return { success: true };
  },
  getExpenses: () => ({ success: true, data: [...expenses] }),
  addExpense: ({ expense }) => {
    expenses.push(expense);
    return { success: true };
  },
  getNotifications: () => ({ success: true, data: [...notifications].reverse() }),
  addNotification: (payload) => {
    const n = payload?.notification || payload || {};
    const type = String(n.type || "general").toLowerCase() === "personal"
      ? "personal" : "general";
    const note = {
      id: n.id || `NTF-${Date.now()}`,
      date: n.date || new Date().toISOString(),
      title: n.title || "",
      message: n.message || "",
      type,
      memberId: type === "personal" ? n.memberId || "" : "",
      memberName: type === "personal" ? n.memberName || "" : "All members",
      createdBy: n.createdBy || "Admin",
      read: "No",
    };
    notifications.push(note);
    return { success: true, data: note };
  },
  sendNotification: (payload) => demo.addNotification(payload),
  deleteNotification: ({ id }) => {
    const i = notifications.findIndex((n) => String(n.id) === String(id));
    if (i === -1) return { success: false, message: "Notification not found" };
    notifications.splice(i, 1);
    return { success: true };
  },
  markNotificationsRead: ({ id } = {}) => {
    notifications.forEach((n) => {
      if (!id || String(n.id) === String(id)) n.read = "Yes";
    });
    return { success: true };
  },
  markNotificationRead: (payload) => demo.markNotificationsRead(payload),
};
