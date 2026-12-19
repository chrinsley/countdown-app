// Where the JWTs live. localStorage survives page reloads and works across the
// Vercel (frontend) / Render (backend) domains, unlike cookies.
// Trade-off: any script running on your page can read it, so never add
// untrusted third-party scripts to this site.
const ACCESS = "countdown.access";
const REFRESH = "countdown.refresh";

function read(key: string): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const tokens = {
  getAccess: () => read(ACCESS),
  getRefresh: () => read(REFRESH),
  set(access: string, refresh: string) {
    try {
      window.localStorage.setItem(ACCESS, access);
      window.localStorage.setItem(REFRESH, refresh);
    } catch {
      /* storage blocked: the user just has to log in again next visit */
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(ACCESS);
      window.localStorage.removeItem(REFRESH);
    } catch {
      /* ignore */
    }
  },
};
