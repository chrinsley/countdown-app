import type { Countdown } from "./types";

/**
 * >>> YOUR BROWSER-SIDE "COUNTDOWN FINISHED" CODE GOES HERE <<<
 *
 * Runs once in the visitor's browser at the moment the timer they are
 * watching reaches zero. It does not run when someone opens a countdown that
 * had already finished. Use it for things the visitor should see or hear:
 * confetti, a sound, a redirect, a notification.
 *
 * For side effects that must happen exactly once no matter who is watching
 * (emails, webhooks), use the server-side hook in
 * backend/countdowns/actions.py instead.
 */
export function onCountdownComplete(countdown: Countdown): void {
  console.log("Countdown finished:", countdown.title);
  // TODO: implement your action, e.g.
  // window.location.href = "https://example.com/launch";
}
