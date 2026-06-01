import { Capacitor } from "@capacitor/core";

export const isNative = () => {
  try {
    return Capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
};

export const nativePlatform = () => {
  try {
    return Capacitor?.getPlatform?.() || "web";
  } catch {
    return "web";
  }
};

export async function initNativeShell() {
  if (!isNative()) return;

  document.documentElement.classList.add("is-native");
  document.documentElement.classList.add(`is-${nativePlatform()}`);

  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Light });
    if (nativePlatform() === "android") {
      await StatusBar.setBackgroundColor({ color: "#059669" });
      await StatusBar.setOverlaysWebView({ overlay: false });
    }
  } catch (e) {
    // status bar plugin not available — non-fatal
  }
}