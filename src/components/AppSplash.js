import React, { useEffect, useState } from "react";
import { SplashScreen } from "@capacitor/splash-screen";

// Phone app: the animated splash shown when the app opens. Android's own splash
// (the JFF mark on green, see styles.xml) hands over to this one as soon as the page
// is ready; together they last about 5 seconds. Styles are in index.css (.jff-splash*).
const SHOW_MS = 4200;
// Keep in step with versionName in android/app/build.gradle.
const VERSION = "1.0";
const FADE_MS = 350;
const PARTICLES = [
  { x: 12, size: 22, delay: 0.4, dur: 4.2, coin: true },
  { x: 28, size: 6, delay: 1.0, dur: 3.6 },
  { x: 44, size: 16, delay: 2.0, dur: 4.6, coin: true },
  { x: 58, size: 5, delay: 0.2, dur: 3.2 },
  { x: 72, size: 20, delay: 1.4, dur: 4.0, coin: true },
  { x: 86, size: 7, delay: 0.7, dur: 3.8 },
  { x: 20, size: 5, delay: 2.4, dur: 3.4 },
  { x: 90, size: 14, delay: 2.8, dur: 4.4, coin: true },
  { x: 36, size: 6, delay: 3.0, dur: 3.0 },
  { x: 64, size: 5, delay: 1.8, dur: 3.5 },
];

export default function AppSplash({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
    const t1 = setTimeout(() => setLeaving(true), SHOW_MS);
    const t2 = setTimeout(() => onDone?.(), SHOW_MS + FADE_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`jff-splash ${leaving ? "jff-splash-leave" : ""}`}
      style={{ "--jff-show": `${SHOW_MS}ms` }}
      role="status"
      aria-label="Joint Family Fund is starting"
    >
      <div className="jff-splash-glow" />
      {/* Gold coins and sparkles drifting up behind the logo */}
      <div className="jff-splash-particles" aria-hidden="true">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={p.coin ? "jff-coin" : "jff-spark"}
            style={{ left: `${p.x}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }}
          >
            {p.coin ? "Rs" : null}
          </span>
        ))}
      </div>
      <div className="jff-splash-ring" />
      <div className="jff-splash-ring" style={{ animationDelay: "1.2s" }} />

      <div className="jff-splash-center">
        <div className="jff-splash-float">
        <svg viewBox="96 80 320 340" width="132" height="140" className="jff-splash-mark" aria-hidden="true">
          <defs>
            <linearGradient id="jffSplashGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fde68a" />
              <stop offset="1" stopColor="#f59e0b" />
            </linearGradient>
            <clipPath id="jffSplashClip">
              <text x="256" y="350" textAnchor="middle" fontFamily="Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif" fontWeight="800" fontSize="170" letterSpacing="-6">
                JFF
              </text>
            </clipPath>
            <linearGradient id="jffSplashShine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="jff-splash-roof"
            d="M120 196 L256 104 L392 196"
            fill="none"
            stroke="url(#jffSplashGold)"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            className="jff-splash-letters"
            x="256"
            y="350"
            textAnchor="middle"
            fontFamily="Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
            fontWeight="800"
            fontSize="170"
            letterSpacing="-6"
            fill="#ffffff"
          >
            JFF
          </text>
          <rect className="jff-splash-line" x="150" y="384" width="212" height="16" rx="8" fill="#a7f3d0" />
          <g clipPath="url(#jffSplashClip)">
            <rect className="jff-splash-shine" x="60" y="200" width="70" height="230" fill="url(#jffSplashShine)" />
          </g>
        </svg>
        </div>

        <h1 className="jff-splash-title">
          {"Joint Family Fund".split("").map((ch, i) => (
            <span key={i} style={{ animationDelay: `${(1.3 + i * 0.035).toFixed(3)}s` }}>
              {ch === " " ? "\u00a0" : ch}
            </span>
          ))}
        </h1>
        <p className="jff-splash-tagline">Family welfare savings</p>
      </div>

      <div className="jff-splash-bottom">
        <div className="jff-splash-bar">
          <span />
        </div>
        <p className="jff-splash-note">
          Loading<span className="jff-dot">.</span>
          <span className="jff-dot" style={{ animationDelay: "0.2s" }}>.</span>
          <span className="jff-dot" style={{ animationDelay: "0.4s" }}>.</span>
        </p>
        <p className="jff-splash-version">Version {VERSION}</p>
      </div>
    </div>
  );
}
