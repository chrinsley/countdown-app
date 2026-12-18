"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import ThemePicker from "@/components/ThemePicker";
import { api } from "@/lib/api";

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in local time.
function toLocalInput(date: Date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}

export default function CountdownForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [when, setWhen] = useState("");
  const [theme, setTheme] = useState("love");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!when) {
      setError("Pick a date and time.");
      return;
    }
    setBusy(true);
    try {
      const created = await api.create({
        title,
        description,
        target_datetime: new Date(when).toISOString(),
        theme,
      });
      router.push(`/countdown/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <h2>New countdown</h2>

      <label>
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          placeholder="Product launch"
        />
      </label>

      <label>
        Note (optional)
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={3}
        />
      </label>

      <label>
        Ends at
        <input
          type="datetime-local"
          value={when}
          min={toLocalInput(new Date())}
          onChange={(e) => setWhen(e.target.value)}
          required
        />
      </label>

      <ThemePicker value={theme} onChange={setTheme} />

      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy}>
        {busy ? "Starting…" : "Start countdown"}
      </button>
    </form>
  );
}
