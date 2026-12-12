import html2canvas from "html2canvas";

// Turns an element into a canvas for sharing. html2canvas measures text with a hidden
// <img>, and Tailwind sets img to display:block, which makes every line of text land a
// few pixels too low. Putting img back to inline while it measures keeps text in place.
export async function captureCard(el, options = {}) {
  const fix = document.createElement("style");
  fix.textContent = "img { display: inline !important; }";
  document.head.appendChild(fix);
  try {
    return await html2canvas(el, {
      scale: 3,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      ...options,
    });
  } finally {
    fix.remove();
  }
}

// Canvas to a file Blob. Uses toDataURL: on the phone's WebView canvas.toBlob takes
// several seconds (13 s for a receipt), toDataURL well under one.
export function canvasToBlob(canvas, type = "image/png", quality) {
  const url = canvas.toDataURL(type, quality);
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}
