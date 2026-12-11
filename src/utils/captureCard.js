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
