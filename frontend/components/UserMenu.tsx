"use client";

import { useAuth } from "@/context/AuthContext";

export default function UserMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="userbar">
      <span>
        Signed in as <strong>{user.username}</strong>
      </span>
      <button type="button" onClick={logout}>
        Log out
      </button>
    </div>
  );
}
