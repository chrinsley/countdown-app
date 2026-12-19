export interface Countdown {
  id: string;
  title: string;
  description: string;
  target_datetime: string; // ISO 8601, UTC
  theme: string; // see lib/themes.ts
  created_at: string;
  completed_at: string | null;
  is_finished: boolean;
  server_time: string; // used to correct for a wrong local clock
}

export interface CountdownInput {
  title: string;
  description: string;
  target_datetime: string;
  theme: string;
}

export interface AuthUser {
  id: number;
  email: string;
}
