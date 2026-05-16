export const THEME_KEY = "fwf_theme";

export const getStoredTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY) || "light";
  } catch {
    return "light";
  }
};

const prefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

export const resolveTheme = (mode) => {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return prefersDark() ? "dark" : "light";
};

export const applyTheme = (mode) => {
  const resolved = resolveTheme(mode);
  const root = document.documentElement;
  if (resolved === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
};

export const setTheme = (mode) => {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {}
  applyTheme(mode);
  try {
    window.dispatchEvent(new CustomEvent("themechange", { detail: mode }));
  } catch {}
};

export const initTheme = () => {
  applyTheme(getStoredTheme());
  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      if (getStoredTheme() === "system") applyTheme("system");
    };
    if (mq.addEventListener) mq.addEventListener("change", listener);
    else mq.addListener(listener);
  }
};
