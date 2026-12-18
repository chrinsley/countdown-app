"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useCountdown } from "@/hooks/useCountdown";
import { api } from "@/lib/api";
import { getTheme } from "@/lib/themes";
import type { Countdown } from "@/lib/types";

function Remaining({ c }: { c: Countdown }) {
  const { finished, days, hours, minutes, seconds } = useCountdown(
    c.target_datetime,
    c.server_time,
  );
  if (finished) return <span className="row__time row__time--done">Finished</span>;
  const text =
    days > 0
      ? `${days}d ${hours}h ${minutes}m`
      : hours > 0
        ? `${hours}h ${minutes}m ${seconds}s`
        : `${minutes}m ${seconds}s`;
  return <span className="row__time">{text}</span>;
}

export default function CountdownList() {
  const [items, setItems] = useState<Countdown[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .list()
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  async function remove(c: Countdown) {
    if (!window.confirm(`Delete “${c.title}”?`)) return;
    try {
      await api.remove(c.id);
      setItems((prev) => prev?.filter((i) => i.id !== c.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t delete that countdown.");
    }
  }

  if (error) return <p className="form__error" role="alert">{error}</p>;
  if (!items) return <p className="muted">Loading…</p>;
  if (items.length === 0) {
    return <p className="muted">No countdowns yet. Create your first one.</p>;
  }

  return (
    <ul className="list">
      {items.map((c) => {
        const theme = getTheme(c.theme);
        return (
        <li key={c.id} className="row">
          <span
            className="row__swatch"
            style={{ background: theme.background, color: theme.text }}
            aria-hidden="true"
          >
            {theme.icon}
          </span>
          <Link href={`/countdown/${c.id}`} className="row__main">
            <span className="row__title">{c.title}</span>
            <span className="row__date">
              {new Date(c.target_datetime).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </Link>
          <Remaining c={c} />
          <button className="row__delete" onClick={() => remove(c)} aria-label={`Delete ${c.title}`}>
            Delete
          </button>
        </li>
        );
      })}
    </ul>
  );
}
