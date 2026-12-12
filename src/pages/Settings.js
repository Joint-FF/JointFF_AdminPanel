import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  FiSettings,
  FiSave,
  FiRotateCcw,
  FiHome,
  FiPhone,
  FiMail,
  FiMapPin,
  FiDollarSign,
  FiFileText,
  FiUser,
  FiLock,
  FiEye,
  FiEyeOff,
  FiPlus,
  FiX,
  FiBell,
  FiMonitor,
  FiShield,
  FiSun,
  FiMoon,
  FiHelpCircle,
  FiMessageSquare,
  FiMessageCircle,
  FiExternalLink,
  FiChevronDown,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { getStoredTheme, setTheme } from "../utils/theme";

const STORAGE_KEY = "fwf_settings";

const defaultSettings = {
  organization: {
    name: "Joint Family Fund",
    tagline: "Family Welfare Fund Admin Panel",
    email: "",
    phone: "",
    address: "",
    currency: "PKR",
  },
  defaults: {
    monthlyPresets: [500, 300],
    familyGroups: ["Group A", "Group B", "Group C"],
    paymentMethods: ["Cash", "Easypaisa", "JazzCash", "Bank Transfer", "Cheque"],
  },
  receipt: {
    prefix: "RCP-",
    footerText: "Thank you for your contribution.",
    signature: "Admin",
  },
  preferences: {
    sidebarCollapsed: false,
    notifications: true,
    confirmDelete: true,
  },
};

const loadSettings = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw);
    return {
      organization: { ...defaultSettings.organization, ...(parsed.organization || {}) },
      defaults: { ...defaultSettings.defaults, ...(parsed.defaults || {}) },
      receipt: { ...defaultSettings.receipt, ...(parsed.receipt || {}) },
      preferences: { ...defaultSettings.preferences, ...(parsed.preferences || {}) },
    };
  } catch {
    return defaultSettings;
  }
};

function Section({ icon: Icon, title, subtitle, children, footer }) {
  return (
    <section className="card !p-0 overflow-hidden">
      <div className="flex items-start gap-3 px-5 py-4 border-b border-gray-100">
        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
          {Icon && <Icon size={18} />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-gray-800">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="p-5">{children}</div>
      {footer && (
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
          {footer}
        </div>
      )}
    </section>
  );
}

function Field({ label, hint, children, required }) {
  return (
    <div>
      <label className="label">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function FieldIcon({ icon: Icon, children }) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      )}
      {children}
    </div>
  );
}

function TagListEditor({ value = [], onChange, placeholder }) {
  const [input, setInput] = useState("");

  const add = () => {
    const v = input.trim();
    if (!v) return;
    if (value.includes(v)) {
      toast.error("Already added");
      return;
    }
    onChange([...value, v]);
    setInput("");
  };

  const remove = (v) => onChange(value.filter((x) => x !== v));

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="input"
        />
        <button type="button" onClick={add} className="btn-outline shrink-0">
          <FiPlus /> Add
        </button>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {value.length === 0 ? (
          <span className="text-xs text-gray-400">No items yet</span>
        ) : (
          value.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-sm font-medium border border-brand-100"
            >
              {v}
              <button
                type="button"
                onClick={() => remove(v)}
                className="text-brand-600 hover:text-brand-800"
                aria-label={`Remove ${v}`}
              >
                <FiX size={14} />
              </button>
            </span>
          ))
        )}
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex items-start justify-between gap-3 cursor-pointer">
      <span className="flex-1">
        <span className="block text-sm font-semibold text-gray-800">{label}</span>
        {description && (
          <span className="block text-xs text-gray-500 mt-0.5">{description}</span>
        )}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <span className="w-11 h-6 rounded-full bg-gray-200 peer-checked:bg-brand-600 transition" />
        <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow peer-checked:translate-x-5 transition" />
      </span>
    </label>
  );
}

export default function Settings() {
  const { user, login } = useAuth();
  const [settings, setSettings] = useState(loadSettings);
  const [initial, setInitial] = useState(settings);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [themeMode, setThemeMode] = useState(getStoredTheme);
  const [openFaq, setOpenFaq] = useState(0);

  const onThemeChange = (mode) => {
    setThemeMode(mode);
    setTheme(mode);
    toast.success(`Theme set to ${mode}`);
  };

  const faqs = [
    {
      q: "How do I add a new member?",
      a: "Go to Members → Add Member. Fill in the required fields (ID, Name, Mobile) and click Save Member.",
    },
    {
      q: "How do I record a payment and print the receipt?",
      a: "Open Add Payment, select a member, enter the received amount, then click 'Receipt' to save and open the printable receipt — or click 'Save' to only save without printing.",
    },
    {
      q: "Can I change the default monthly contribution amounts?",
      a: "Yes — go to Settings → Defaults → Monthly Contribution Presets and add/remove values.",
    },
    {
      q: "Where is my data stored?",
      a: "When connected to the Google Apps Script backend, data is stored in your linked Google Sheet. Otherwise, the app runs in Demo mode using in-memory data.",
    },
    {
      q: "How do I switch between light and dark mode?",
      a: "In Settings → Appearance pick Light, Dark, or System (matches your device).",
    },
  ];

  useEffect(() => {
    setInitial(loadSettings());
  }, []);

  const dirty = useMemo(
    () => JSON.stringify(settings) !== JSON.stringify(initial),
    [settings, initial]
  );

  const updateGroup = (group, patch) =>
    setSettings((s) => ({ ...s, [group]: { ...s[group], ...patch } }));

  const onSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setInitial(settings);
    toast.success("Settings saved");
  };

  const onReset = () => {
    setSettings(defaultSettings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSettings));
    setInitial(defaultSettings);
    toast.success("Settings reset to defaults");
  };

  const onSaveProfile = () => {
    const name = settings.organization.signatureName || user?.name || "Admin";
    const updated = { ...(user || {}), name };
    login(updated);
    toast.success("Profile updated");
  };

  const onChangePassword = () => {
    if (!pwd.current || !pwd.next || !pwd.confirm) {
      toast.error("Fill all password fields");
      return;
    }
    if (pwd.next.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (pwd.next !== pwd.confirm) {
      toast.error("New passwords do not match");
      return;
    }
    setPwd({ current: "", next: "", confirm: "" });
    toast.success("Password updated (demo)");
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div className="page-head">
          <p className="text-xs uppercase tracking-[0.18em] text-brand-600 font-bold">
            Configuration
          </p>
          <h1 className="text-2xl font-bold text-gray-800 mt-1 flex items-center gap-2">
            <FiSettings /> Settings
          </h1>
          <p className="text-sm text-gray-500">
            Manage your fund preferences, defaults and account settings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onReset} className="btn-outline text-sm">
            <FiRotateCcw /> Reset to defaults
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!dirty}
            className="btn-primary text-sm"
          >
            <FiSave /> {dirty ? "Save Changes" : "Saved"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Organization */}
        <Section
          icon={FiHome}
          title="Organization"
          subtitle="Public name and contact details used in receipts and emails"
        >
          <div className="space-y-3">
            <Field label="Fund Name" required>
              <FieldIcon icon={FiHome}>
                <input
                  className="input pl-10"
                  value={settings.organization.name}
                  onChange={(e) =>
                    updateGroup("organization", { name: e.target.value })
                  }
                  placeholder="Joint Family Fund"
                />
              </FieldIcon>
            </Field>
            <Field label="Tagline">
              <input
                className="input"
                value={settings.organization.tagline}
                onChange={(e) =>
                  updateGroup("organization", { tagline: e.target.value })
                }
                placeholder="Short description"
              />
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Contact Email">
                <FieldIcon icon={FiMail}>
                  <input
                    type="email"
                    className="input pl-10"
                    value={settings.organization.email}
                    onChange={(e) =>
                      updateGroup("organization", { email: e.target.value })
                    }
                    placeholder="admin@example.com"
                  />
                </FieldIcon>
              </Field>
              <Field label="Phone">
                <FieldIcon icon={FiPhone}>
                  <input
                    className="input pl-10"
                    value={settings.organization.phone}
                    onChange={(e) =>
                      updateGroup("organization", { phone: e.target.value })
                    }
                    placeholder="+92 300 1234567"
                  />
                </FieldIcon>
              </Field>
            </div>
            <Field label="Address">
              <FieldIcon icon={FiMapPin}>
                <textarea
                  className="input pl-10 min-h-[70px] pt-2.5"
                  value={settings.organization.address}
                  onChange={(e) =>
                    updateGroup("organization", { address: e.target.value })
                  }
                  placeholder="Street, City, Country"
                />
              </FieldIcon>
            </Field>
            <Field label="Currency" hint="Used for formatting amounts">
              <select
                className="input"
                value={settings.organization.currency}
                onChange={(e) =>
                  updateGroup("organization", { currency: e.target.value })
                }
              >
                <option value="PKR">PKR — Pakistani Rupee</option>
                <option value="INR">INR — Indian Rupee</option>
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GBP">GBP — British Pound</option>
                <option value="AED">AED — UAE Dirham</option>
                <option value="SAR">SAR — Saudi Riyal</option>
              </select>
            </Field>
          </div>
        </Section>

        {/* Defaults */}
        <Section
          icon={FiDollarSign}
          title="Defaults"
          subtitle="Preset values used when adding members and payments"
        >
          <div className="space-y-4">
            <Field
              label="Monthly Contribution Presets"
              hint="Press Enter or click Add. These appear as quick-pick buttons on the Add Member form."
            >
              <TagListEditor
                value={settings.defaults.monthlyPresets.map(String)}
                onChange={(arr) =>
                  updateGroup("defaults", {
                    monthlyPresets: arr
                      .map((v) => Number(v))
                      .filter((n) => !Number.isNaN(n) && n > 0),
                  })
                }
                placeholder="e.g. 1000"
              />
            </Field>
            <Field
              label="Family Groups"
              hint="Predefined groups available when categorizing members."
            >
              <TagListEditor
                value={settings.defaults.familyGroups}
                onChange={(arr) =>
                  updateGroup("defaults", { familyGroups: arr })
                }
                placeholder="e.g. Group A"
              />
            </Field>
            <Field label="Payment Methods">
              <TagListEditor
                value={settings.defaults.paymentMethods}
                onChange={(arr) =>
                  updateGroup("defaults", { paymentMethods: arr })
                }
                placeholder="e.g. Cash"
              />
            </Field>
          </div>
        </Section>

        {/* Receipt */}
        <Section
          icon={FiFileText}
          title="Receipts"
          subtitle="Branding and content for printable receipts"
        >
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Receipt Prefix" hint="e.g. RCP- produces RCP-100001">
                <input
                  className="input"
                  value={settings.receipt.prefix}
                  onChange={(e) =>
                    updateGroup("receipt", { prefix: e.target.value })
                  }
                  placeholder="RCP-"
                />
              </Field>
              <Field label="Signature Name">
                <FieldIcon icon={FiUser}>
                  <input
                    className="input pl-10"
                    value={settings.receipt.signature}
                    onChange={(e) =>
                      updateGroup("receipt", { signature: e.target.value })
                    }
                    placeholder="Authorized signatory"
                  />
                </FieldIcon>
              </Field>
            </div>
            <Field label="Footer Text" hint="Appears at the bottom of every receipt">
              <textarea
                className="input min-h-[80px]"
                value={settings.receipt.footerText}
                onChange={(e) =>
                  updateGroup("receipt", { footerText: e.target.value })
                }
                placeholder="Thank you message or terms"
              />
            </Field>
          </div>
        </Section>

        {/* Appearance */}
        <Section
          icon={FiSun}
          title="Appearance"
          subtitle="Light, Dark or System — applied instantly across the app"
        >
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: "light", label: "Light", icon: FiSun, preview: "bg-white border-gray-200" },
              { value: "dark", label: "Dark", icon: FiMoon, preview: "bg-[#0b1220] border-[#1f2a44]" },
              { value: "system", label: "System", icon: FiMonitor, preview: "bg-gradient-to-br from-white to-[#0b1220] border-gray-300" },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = themeMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onThemeChange(opt.value)}
                  className={`group rounded-xl border-2 p-3 transition text-left ${
                    active
                      ? "border-brand-600 ring-2 ring-brand-200"
                      : "border-gray-200 hover:border-brand-300"
                  }`}
                >
                  <div className={`h-12 rounded-lg mb-3 border ${opt.preview}`} />
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                      <Icon size={14} />
                      {opt.label}
                    </span>
                    {active && (
                      <span className="w-4 h-4 rounded-full bg-brand-600 flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-gray-400 mt-3">
            Current: <span className="font-semibold text-gray-600">{themeMode}</span>
          </p>
        </Section>

        {/* Preferences */}
        <Section
          icon={FiMonitor}
          title="Preferences"
          subtitle="Interface and behavior options"
        >
          <div className="space-y-4 divide-y divide-gray-100">
            <Toggle
              label="Collapse sidebar by default"
              description="Start with a compact sidebar on every page load."
              checked={settings.preferences.sidebarCollapsed}
              onChange={(v) =>
                updateGroup("preferences", { sidebarCollapsed: v })
              }
            />
            <div className="pt-4">
              <Toggle
                label="Enable notifications"
                description="Show toast notifications for actions like save, delete and errors."
                checked={settings.preferences.notifications}
                onChange={(v) =>
                  updateGroup("preferences", { notifications: v })
                }
              />
            </div>
            <div className="pt-4">
              <Toggle
                label="Confirm before delete"
                description="Always show a confirmation dialog before deleting members or payments."
                checked={settings.preferences.confirmDelete}
                onChange={(v) =>
                  updateGroup("preferences", { confirmDelete: v })
                }
              />
            </div>
          </div>
        </Section>

        {/* Account / Profile */}
        <Section
          icon={FiUser}
          title="Account"
          subtitle="Logged-in user details"
          footer={
            <span className="inline-flex items-center gap-1.5">
              <FiShield size={12} className="text-brand-600" />
              Account changes apply to your current session.
            </span>
          }
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-ocean-500 text-white flex items-center justify-center font-bold">
              J
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-gray-800 truncate">JFF</p>
              <p className="text-xs text-gray-500">
                {user?.role || "Administrator"}
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <Field label="Display Name">
              <FieldIcon icon={FiUser}>
                <input
                  className="input pl-10"
                  value={user?.name || ""}
                  onChange={(e) =>
                    login({ ...(user || {}), name: e.target.value })
                  }
                  placeholder="Your name"
                />
              </FieldIcon>
            </Field>
            <button
              type="button"
              onClick={onSaveProfile}
              className="btn-outline text-sm"
            >
              <FiSave /> Update Profile
            </button>
          </div>
        </Section>

        {/* Password */}
        <Section
          icon={FiLock}
          title="Change Password"
          subtitle="Update the admin login password"
          footer="Demo only — password changes are not persisted to the server."
        >
          <div className="space-y-3">
            <Field label="Current Password">
              <FieldIcon icon={FiLock}>
                <input
                  type={showPwd ? "text" : "password"}
                  className="input pl-10 pr-10"
                  value={pwd.current}
                  onChange={(e) =>
                    setPwd((p) => ({ ...p, current: e.target.value }))
                  }
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPwd ? "Hide" : "Show"}
                >
                  {showPwd ? <FiEyeOff /> : <FiEye />}
                </button>
              </FieldIcon>
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="New Password" hint="Minimum 6 characters">
                <FieldIcon icon={FiLock}>
                  <input
                    type={showPwd ? "text" : "password"}
                    className="input pl-10"
                    value={pwd.next}
                    onChange={(e) =>
                      setPwd((p) => ({ ...p, next: e.target.value }))
                    }
                    placeholder="••••••••"
                  />
                </FieldIcon>
              </Field>
              <Field label="Confirm Password">
                <FieldIcon icon={FiLock}>
                  <input
                    type={showPwd ? "text" : "password"}
                    className="input pl-10"
                    value={pwd.confirm}
                    onChange={(e) =>
                      setPwd((p) => ({ ...p, confirm: e.target.value }))
                    }
                    placeholder="••••••••"
                  />
                </FieldIcon>
              </Field>
            </div>
            <button
              type="button"
              onClick={onChangePassword}
              className="btn-primary text-sm"
            >
              <FiLock /> Update Password
            </button>
          </div>
        </Section>

        {/* Notifications quick-status */}
        <Section
          icon={FiBell}
          title="System Info"
          subtitle="Read-only details about this admin panel"
        >
          <dl className="text-sm divide-y divide-gray-100">
            <div className="flex items-center justify-between py-2">
              <dt className="text-gray-500">App Version</dt>
              <dd className="font-semibold text-gray-800">1.0.0</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-gray-500">Mode</dt>
              <dd className="font-semibold text-gray-800">Demo</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-gray-500">Storage</dt>
              <dd className="font-semibold text-gray-800">Local</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-gray-500">Last Saved</dt>
              <dd className="font-semibold text-gray-800">
                {dirty ? (
                  <span className="text-amber-600">Unsaved changes</span>
                ) : (
                  "Just now"
                )}
              </dd>
            </div>
          </dl>
        </Section>

        {/* Help & Support */}
        <Section
          icon={FiHelpCircle}
          title="Help & Support"
          subtitle="Get answers, read docs, or contact the admin team"
        >
          <div className="grid grid-cols-2 gap-2 mb-4">
            <a
              href={`mailto:${settings.organization.email || "support@example.com"}`}
              className="rounded-xl border border-gray-200 p-3 hover:border-brand-300 hover:bg-brand-50/40 transition flex items-start gap-3"
            >
              <span className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <FiMail />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800">Email Support</p>
                <p className="text-xs text-gray-500 truncate">
                  {settings.organization.email || "support@example.com"}
                </p>
              </div>
            </a>
            <a
              href={`tel:${settings.organization.phone || ""}`}
              className="rounded-xl border border-gray-200 p-3 hover:border-brand-300 hover:bg-brand-50/40 transition flex items-start gap-3"
            >
              <span className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <FiPhone />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800">Call Admin</p>
                <p className="text-xs text-gray-500 truncate">
                  {settings.organization.phone || "Add a phone number in Organization"}
                </p>
              </div>
            </a>
            <a
              href="https://wa.me/923422223234?text=Hello%2C%20I%20need%20help%20with%20Joint%20Family%20Fund%20admin%20panel."
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-gray-200 p-3 hover:border-emerald-300 hover:bg-emerald-50/40 transition flex items-start gap-3"
            >
              <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <FiMessageCircle />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                  WhatsApp <FiExternalLink size={11} />
                </p>
                <p className="text-xs text-gray-500">Chat on 0342 222 3234</p>
              </div>
            </a>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("faq-block");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="rounded-xl border border-gray-200 p-3 hover:border-brand-300 hover:bg-brand-50/40 transition flex items-start gap-3 text-left"
            >
              <span className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <FiMessageSquare />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800">FAQs</p>
                <p className="text-xs text-gray-500">Browse common questions</p>
              </div>
            </button>
          </div>

          <div id="faq-block" className="border-t border-gray-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Frequently Asked
            </p>
            <div className="space-y-2">
              {faqs.map((f, i) => {
                const open = openFaq === i;
                return (
                  <div
                    key={i}
                    className={`rounded-xl border transition ${
                      open
                        ? "border-brand-200 bg-brand-50/30"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : i)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
                    >
                      <span className="text-sm font-semibold text-gray-800">
                        {f.q}
                      </span>
                      <FiChevronDown
                        className={`text-gray-400 transition-transform shrink-0 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-4 pb-3 text-sm text-gray-600 leading-relaxed">
                        {f.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </Section>
      </div>

      {/* Sticky save bar */}
      {dirty && (
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 shadow-soft">
          <div className="max-w-screen-2xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-3">
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-gray-800">Unsaved changes.</span>{" "}
              Save to apply your settings.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSettings(initial)}
                className="btn-outline text-sm"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={onSave}
                className="btn-primary text-sm"
              >
                <FiSave /> Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
