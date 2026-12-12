"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Search,
  Sparkles,
  Grid3X3,
  TerminalSquare,
  Bell,
  CircleHelp,
  Settings,
  ChevronDown,
} from "lucide-react";

import { useAuth } from "@/providers/AuthProvider";

export default function TopNavigation() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    try {
      await logout();
      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please retry.");
    }
  }

  return (
    <header className="aws-topbar">

      <div className="aws-brand">
        <svg viewBox="0 0 48 36" width="40" height="32">
          <text
            x="3"
            y="20"
            fontSize="23"
            fontWeight="bold"
            fill="#161616"
          >
            aws
          </text>

          <path
            d="M4 25 Q23 39 43 24"
            stroke="#ff9900"
            strokeWidth="3"
            fill="none"
          />
        </svg>
      </div>

      <div className="topbar-divider" />

      <button className="icon-button" aria-label="Assistant">
        <Sparkles size={17} />
      </button>

      <div className="topbar-divider" />

      <button className="icon-button" aria-label="Services">
        <Grid3X3 size={17} />
      </button>

      <div className="global-search">
        <Search size={17} />

        <input
          placeholder="Search"
          aria-label="Search services"
        />

        <span>[Alt+S]</span>
        <Sparkles size={15} />
      </div>

      <div className="topbar-spacer" />

      <div className="topbar-tools">
        <button className="icon-button" aria-label="CloudShell">
          <TerminalSquare size={17} />
        </button>

        <button className="icon-button" aria-label="Notifications">
          <Bell size={17} />
        </button>

        <button className="icon-button" aria-label="Help">
          <CircleHelp size={17} />
        </button>

        <button className="icon-button" aria-label="Settings">
          <Settings size={17} />
        </button>
      </div>

      <button className="region-button">
        Global <ChevronDown size={13} />
      </button>

      <div className="account-container">

        <button
          className="account-button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className="account-name">
            {user?.display_name}
            <ChevronDown size={12} />
          </span>

          <span className="account-email">
            {user?.email}
          </span>
        </button>

        {menuOpen && (
          <div className="account-dropdown">
            <strong>{user?.display_name}</strong>
            <p>{user?.email}</p>

            <hr />

            <p>Account</p>
            <p>Organization</p>
            <p>Billing and Cost Management</p>
            <p>Security credentials</p>

            <hr />

            {error && <p role="alert">{error}</p>}

            <button onClick={handleLogout}>
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}