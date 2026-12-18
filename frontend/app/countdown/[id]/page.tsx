"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import CountdownScreen from "@/components/CountdownScreen";
import { api, ApiError } from "@/lib/api";
import type { Countdown } from "@/lib/types";

export default function CountdownPage() {
  const { id } = useParams<{ id: string }>();
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get(id)
      .then((c) => !cancelled && setCountdown(c))
      .catch((e: Error) => {
        if (cancelled) return;
        setError(
          e instanceof ApiError && e.status === 404
            ? "This countdown doesn’t exist or was deleted."
            : e.message,
        );
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <main className="home">
        <p className="form__error" role="alert">{error}</p>
        <Link href="/">Back to all countdowns</Link>
      </main>
    );
  }
  if (!countdown) return <main className="home"><p className="muted">Loading…</p></main>;
  return <CountdownScreen initial={countdown} />;
}
