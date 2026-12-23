"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import PushNotificationButton from "@/components/PushNotificationButton";

export default function UserMenu() {
  const { user, logout } = useAuth();
  return (
    <nav className="userbar" aria-label="Main navigation">
      <Link href="/" className="userbar__brand">
        <span className="userbar__mark" aria-hidden="true">◷</span>
        <span>Countdown</span>
      </Link>
      {user && (
        <div className="userbar__account">
          <span>Hi, <strong>{user.username}</strong></span>
          <PushNotificationButton />
          <button type="button" onClick={logout}>Log out</button>
        </div>
      )}
    </nav>
  );
}
