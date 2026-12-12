import { Capacitor, registerPlugin } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

// The Android app's own plugin (WhatsAppSharePlugin.java): hands a file to WhatsApp.
const WhatsAppShare = registerPlugin("WhatsAppShare");

// Browser download. Used on the web when sharing is not available.
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Deliver a generated file to the user.
// Phone app: the WebView cannot download files, so the file is written to the app
// cache and the Android share sheet opens (save to Files, WhatsApp, Drive, etc.).
// Web: Web Share with the file when the browser supports it, otherwise a download.
// Without `text`, only the file is shared (no caption or subject).
export async function deliverFile(blob, name, { mime, title, text }) {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: name,
      data: await blobToBase64(blob),
      directory: Directory.Cache,
    });
    try {
      await Share.share({
        ...(text ? { title, text } : {}),
        files: [written.uri],
        dialogTitle: title,
      });
    } catch (err) {
      // Closing the share sheet without picking an app is not a failure.
      if (/cancel/i.test(String(err?.message || ""))) return "canceled";
      throw err;
    }
    return "shared";
  }

  const file = new File([blob], name, { type: mime });
  const shareData = text ? { title, text, files: [file] } : { files: [file] };
  if (
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare(shareData) &&
    navigator.share
  ) {
    await navigator.share(shareData);
    return "shared";
  }
  downloadBlob(blob, name);
  return "downloaded";
}

// Send a file straight to WhatsApp, opening the chat of `phone` (digits with country
// code, e.g. "923001112233") when given. Where that is not possible (no WhatsApp, the
// web, iOS) the usual share sheet or download is used instead.
export async function shareToWhatsApp(blob, name, { mime, title, phone }) {
  if (Capacitor.getPlatform() === "android") {
    const written = await Filesystem.writeFile({
      path: name,
      data: await blobToBase64(blob),
      directory: Directory.Cache,
    });
    try {
      await WhatsAppShare.shareFile({ file: written.uri, mime, phone: phone || "" });
      return "shared";
    } catch (err) {
      console.warn("WhatsApp share unavailable, using the share sheet", err);
    }
  }
  return deliverFile(blob, name, { mime, title });
}
