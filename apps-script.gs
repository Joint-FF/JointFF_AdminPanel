/**
 * Google Apps Script — Family Welfare Fund Backend
 *
 * Setup:
 * 1. Create a Google Sheet with tabs: Users, Members, Payments, Expenses.
 * 2. Add headers as defined in HEADERS below.
 * 3. Paste this script in Extensions → Apps Script.
 * 4. Replace SHEET_ID with your spreadsheet ID.
 * 5. Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Copy the URL into adminpanel/src/api/api.js → API_URL.
 */

const SHEET_ID = "1HE7monycCDa5LXRZmdQf01I4rQoAyNvlJBaupFaO4Q8";

const HEADERS = {
  Users: ["username", "password", "name", "role"],
  Members: [
    "memberId", "name", "fatherName", "mobile", "familyGroup",
    "address", "monthlyAmount", "joiningDate", "status"
  ],
  Payments: [
    "receiptNo", "date", "month", "memberId", "memberName",
    "monthlyContribution", "dueAmount", "receivedAmount", "pendingAmount",
    "paymentMethod", "receivedBy", "status", "notes"
  ],
  Expenses: ["date", "category", "description", "amount", "paidTo", "paymentMethod"],
  Notifications: [
    "id", "date", "title", "message", "type",
    "memberId", "memberName", "createdBy", "read"
  ],
};

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const action = body.action;
    let result;

    switch (action) {
      case "login":         result = login(body); break;
      case "getDashboard":  result = getDashboard(); break;
      case "addMember":     result = addRow("Members", body.member); break;
      case "updateMember":
      case "editMember":
      case "update_member":
      case "updateMembers":
      case "upsertMember":
      case "saveMember":
        result = updateMember(body.member || body);
        break;
      case "deleteMember":
      case "removeMember":
      case "delete_member":
        result = deleteMember(body.memberId || body.id || (body.member && body.member.memberId));
        break;
      case "getMembers":    result = readRows("Members"); break;
      case "addPayment":    result = addRow("Payments", body.payment); break;
      case "updatePayment":
      case "editPayment":
      case "update_payment":
      case "savePayment":
      case "upsertPayment":
        result = updatePayment(body.payment || body);
        break;
      case "deletePayment":
      case "removePayment":
      case "delete_payment":
        result = deletePayment(body.receiptNo || body.id || (body.payment && body.payment.receiptNo));
        break;
      case "getPayments":   result = readRows("Payments"); break;
      case "addExpense":    result = addRow("Expenses", body.expense); break;
      case "getExpenses":   result = readRows("Expenses"); break;
      case "addNotification":
      case "sendNotification":
        result = addNotification(body.notification || body); break;
      case "getNotifications":
        ensureSheet("Notifications");
        result = readRows("Notifications"); break;
      case "deleteNotification":
      case "removeNotification":
        result = deleteNotification(body.id || (body.notification && body.notification.id)); break;
      case "markNotificationsRead":
      case "markNotificationRead":
        result = markNotificationsRead(body.id); break;
      default: result = { success: false, message: "Unknown action" };
    }

    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function ss() { return SpreadsheetApp.openById(SHEET_ID); }
function sheet(name) { return ss().getSheetByName(name); }
function ensureSheet(name) {
  const s = ss();
  let sh = s.getSheetByName(name);
  if (!sh) {
    sh = s.insertSheet(name);
    if (HEADERS[name]) sh.appendRow(HEADERS[name]);
  } else if (sh.getLastRow() === 0 && HEADERS[name]) {
    sh.appendRow(HEADERS[name]);
  }
  return sh;
}
function normKey(v) {
  return String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function findHeaderIndex(headers, candidates) {
  var wanted = (candidates || []).map(normKey);
  for (var i = 0; i < headers.length; i++) {
    if (wanted.indexOf(normKey(headers[i])) >= 0) return i;
  }
  return -1;
}

function readRows(name) {
  const sh = sheet(name);
  if (!sh) return { success: true, data: [] };
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: true, data: [] };
  const headers = values[0];
  const rows = values.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = r[i]);
    return obj;
  });
  return { success: true, data: rows };
}

function addRow(name, payload) {
  if (!payload) return { success: false, message: "Empty payload" };
  const sh = sheet(name);
  const headers = HEADERS[name];
  const row = headers.map(h => payload[h] !== undefined ? payload[h] : "");
  sh.appendRow(row);
  return { success: true };
}

function updateMember(payload) {
  if (!payload) return { success: false, message: "Empty payload" };
  const memberId = String(payload.memberId || "").trim();
  if (!memberId) return { success: false, message: "memberId is required" };

  const sh = sheet("Members");
  if (!sh) return { success: false, message: "Members sheet not found" };

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: false, message: "Member not found" };

  const headers = values[0];
  const idCol = headers.indexOf("memberId");
  if (idCol < 0) return { success: false, message: "memberId column missing" };

  for (var r = 1; r < values.length; r++) {
    if (String(values[r][idCol]).trim() === memberId) {
      const row = headers.map(function (h) {
        return payload[h] !== undefined ? payload[h] : values[r][headers.indexOf(h)];
      });
      sh.getRange(r + 1, 1, 1, row.length).setValues([row]);
      return { success: true };
    }
  }
  return { success: false, message: "Member not found" };
}

function deleteMember(memberId) {
  const id = String(memberId || "").trim();
  if (!id) return { success: false, message: "memberId is required" };

  const sh = sheet("Members");
  if (!sh) return { success: false, message: "Members sheet not found" };

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: false, message: "Member not found" };

  const headers = values[0];
  const idCol = headers.indexOf("memberId");
  if (idCol < 0) return { success: false, message: "memberId column missing" };

  for (var r = values.length - 1; r >= 1; r--) {
    if (String(values[r][idCol]).trim() === id) {
      sh.deleteRow(r + 1);
      return { success: true };
    }
  }
  return { success: false, message: "Member not found" };
}

function updatePayment(payload) {
  if (!payload) return { success: false, message: "Empty payload" };
  const receiptNo = String(payload.receiptNo || "").trim();
  if (!receiptNo) return { success: false, message: "receiptNo is required" };

  const sh = sheet("Payments");
  if (!sh) return { success: false, message: "Payments sheet not found" };

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: false, message: "Payment not found" };

  const headers = values[0];
  const idCol = findHeaderIndex(headers, [
    "receiptNo",
    "receipt_no",
    "receipt no",
    "receipt",
    "id",
  ]);
  if (idCol < 0) return { success: false, message: "receiptNo column missing" };

  for (var r = 1; r < values.length; r++) {
    if (String(values[r][idCol]).trim() === receiptNo) {
      const row = headers.map(function (h) {
        return payload[h] !== undefined ? payload[h] : values[r][headers.indexOf(h)];
      });
      sh.getRange(r + 1, 1, 1, row.length).setValues([row]);
      return { success: true };
    }
  }
  return { success: false, message: "Payment not found" };
}

function deletePayment(receiptNo) {
  const id = String(receiptNo || "").trim();
  if (!id) return { success: false, message: "receiptNo is required" };

  const sh = sheet("Payments");
  if (!sh) return { success: false, message: "Payments sheet not found" };

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: false, message: "Payment not found" };

  const headers = values[0];
  const idCol = findHeaderIndex(headers, [
    "receiptNo",
    "receipt_no",
    "receipt no",
    "receipt",
    "id",
  ]);
  if (idCol < 0) return { success: false, message: "receiptNo column missing" };

  for (var r = values.length - 1; r >= 1; r--) {
    if (String(values[r][idCol]).trim() === id) {
      sh.deleteRow(r + 1);
      return { success: true };
    }
  }
  return { success: false, message: "Payment not found" };
}

function addNotification(payload) {
  if (!payload || (!payload.title && !payload.message)) {
    return { success: false, message: "Title or message is required" };
  }
  const sh = ensureSheet("Notifications");
  const type = String(payload.type || "general").toLowerCase() === "personal"
    ? "personal" : "general";
  const note = {
    id: String(payload.id || ("NTF-" + Date.now())),
    date: payload.date || new Date().toISOString(),
    title: payload.title || "",
    message: payload.message || "",
    type: type,
    memberId: type === "personal" ? String(payload.memberId || "") : "",
    memberName: type === "personal" ? (payload.memberName || "") : "All members",
    createdBy: payload.createdBy || "Admin",
    read: "No",
  };
  const headers = HEADERS.Notifications;
  sh.appendRow(headers.map(function (h) {
    return note[h] !== undefined ? note[h] : "";
  }));
  return { success: true, data: note };
}

function deleteNotification(id) {
  const key = String(id || "").trim();
  if (!key) return { success: false, message: "id is required" };
  const sh = sheet("Notifications");
  if (!sh) return { success: false, message: "Notifications sheet not found" };
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: false, message: "Notification not found" };
  const idCol = values[0].indexOf("id");
  if (idCol < 0) return { success: false, message: "id column missing" };
  for (var r = values.length - 1; r >= 1; r--) {
    if (String(values[r][idCol]).trim() === key) {
      sh.deleteRow(r + 1);
      return { success: true };
    }
  }
  return { success: false, message: "Notification not found" };
}

// Marks one notification read when an id is given, otherwise marks all as read.
function markNotificationsRead(id) {
  const sh = sheet("Notifications");
  if (!sh) return { success: true };
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { success: true };
  const headers = values[0];
  const idCol = headers.indexOf("id");
  const readCol = headers.indexOf("read");
  if (readCol < 0) return { success: false, message: "read column missing" };
  const key = String(id || "").trim();
  for (var r = 1; r < values.length; r++) {
    if (!key || (idCol >= 0 && String(values[r][idCol]).trim() === key)) {
      sh.getRange(r + 1, readCol + 1).setValue("Yes");
    }
  }
  return { success: true };
}

function login(body) {
  const users = readRows("Users").data || [];
  const u = users.find(x =>
    String(x.username) === String(body.username) &&
    String(x.password) === String(body.password)
  );
  if (!u) return { success: false, message: "Invalid credentials" };
  return { success: true, user: { name: u.name || u.username, role: u.role || "Administrator" } };
}

function getDashboard() {
  const members = readRows("Members").data || [];
  const payments = readRows("Payments").data || [];
  const expenses = readRows("Expenses").data || [];

  const totalReceived = payments.reduce((s, p) => s + Number(p.receivedAmount || 0), 0);
  const totalPending  = payments.reduce((s, p) => s + Number(p.pendingAmount || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const currentBalance = totalReceived - totalExpenses;

  const recentPayments = payments
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return {
    success: true,
    data: {
      totalMembers: members.length,
      totalReceived,
      totalPending,
      totalExpenses,
      currentBalance,
      recentPayments,
    },
  };
}
