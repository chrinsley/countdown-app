"use client";

import Link from "next/link";
import { CSSProperties, useEffect, useRef, useState } from "react";
import ThemeParticles from "@/components/ThemeParticles";
import { useCountdown } from "@/hooks/useCountdown";
import { api } from "@/lib/api";
import { onCountdownComplete } from "@/lib/onComplete";
import { getTheme } from "@/lib/themes";
import type { Countdown } from "@/lib/types";

const pad = (n: number) => String(n).padStart(2, "0");

export default function CountdownScreen({ initial }: { initial: Countdown }) {
  const [countdown, setCountdown] = useState(initial);
  const { finished, days, hours, minutes, seconds } = useCountdown(
    countdown.target_datetime,
    countdown.server_time,
  );
  const theme = getTheme(countdown.theme);

  // Was the timer still running when this page opened?
  const startedLive = useRef(!finished);
  const handled = useRef(false);

  useEffect(() => {
    if (!finished || handled.current) return;
    handled.current = true;

    // 1. Browser-side hook (lib/onComplete.ts), only if the visitor watched it end.
    if (startedLive.current) onCountdownComplete(countdown);

    // 2. Tell the server, which runs the once-only hook (backend/countdowns/actions.py).
    if (!countdown.completed_at) {
      api.completeWithRetry(countdown.id).then((updated) => {
        if (updated) {
          setCountdown((c) => ({ ...c, completed_at: updated.completed_at, is_finished: true }));
        }
      });
    }
  }, [finished, countdown]);

  const target = new Date(countdown.target_datetime).toLocaleString(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  });

  const units = [
    { value: days, label: days === 1 ? "day" : "days", pad: false },
    { value: hours, label: hours === 1 ? "hour" : "hours", pad: true },
    { value: minutes, label: minutes === 1 ? "minute" : "minutes", pad: true },
    { value: seconds, label: seconds === 1 ? "second" : "seconds", pad: true },
  ];

  const palette = finished && theme.done ? theme.done : theme;
  const titleFont = theme.font ?? "var(--font-display), Impact, sans-serif";
  const style = {
    "--bg": palette.background,
    "--fg": palette.text,
    "--title-font": titleFont,
    "--num-font": theme.numFont ?? titleFont,
    "--num-scale": theme.numScale ?? 1,
    // Keeps the numbers inside their column when the day count has 3+ digits.
    "--shrink": Math.min(1, 2 / String(days).length),
    "--glow": theme.glow ?? "none",
    "--font-style": theme.italic ? "italic" : "normal",
  } as CSSProperties;

  return (
    <main className="screen" style={style}>
      <ThemeParticles config={theme.particles} intense={finished} />

      <Link href="/" className="screen__back">
        All countdowns
      </Link>

      <header className="screen__head">
        <h1>{countdown.title}</h1>
        {countdown.description && <p>{countdown.description}</p>}
      </header>

      {finished ? (
        <div className="screen__done" role="status">
          <p className="screen__doneTitle">{theme.doneText}</p>
          <p className="screen__when">{countdown.title} ended on {target}.</p>
        </div>
      ) : (
        <>
          <div
            className="clock"
            role="timer"
            aria-label={`${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds left`}
          >
            {units.map((u) => (
              <div key={u.label} className="clock__cell">
                <span
                  key={u.label === "second" || u.label === "seconds" ? seconds : u.label}
                  className="clock__num"
                  aria-hidden="true"
                >
                  {u.pad ? pad(u.value) : u.value}
                </span>
                <span className="clock__label">{u.label}</span>
              </div>
            ))}
          </div>
          <p className="screen__when">Ends on {target}.</p>
        </>
      )}
    </main>
  );
}
