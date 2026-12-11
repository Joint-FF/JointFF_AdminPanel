import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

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
export async function deliverFile(blob, name, { mime, title, text }) {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: name,
      data: await blobToBase64(blob),
      directory: Directory.Cache,
    });
    try {
      await Share.share({ title, text, files: [written.uri], dialogTitle: title });
    } catch (err) {
      // Closing the share sheet without picking an app is not a failure.
      if (/cancel/i.test(String(err?.message || ""))) return "canceled";
      throw err;
    }
    return "shared";
  }

  const file = new File([blob], name, { type: mime });
  const shareData = { title, text, files: [file] };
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
