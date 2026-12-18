"use client";

import { useEffect, useMemo, useState } from "react";

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/**
 * Live time remaining until `targetIso`, measured against the server's clock
 * (`serverTimeIso` is the server's time when the data was fetched).
 */
export function useCountdown(targetIso: string, serverTimeIso: string) {
  const target = useMemo(() => new Date(targetIso).getTime(), [targetIso]);
  const offset = useMemo(
    () => new Date(serverTimeIso).getTime() - Date.now(),
    [serverTimeIso],
  );
  const [now, setNow] = useState(() => Date.now() + offset);

  useEffect(() => {
    const tick = () => {
      const current = Date.now() + offset;
      setNow(current);
      if (current >= target) clearInterval(id);
    };
    const id = setInterval(tick, 250);
    tick();
    return () => clearInterval(id);
  }, [offset, target]);

  const remainingMs = Math.max(0, target - now);
  return { remainingMs, finished: remainingMs === 0, ...splitDuration(remainingMs) };
}
