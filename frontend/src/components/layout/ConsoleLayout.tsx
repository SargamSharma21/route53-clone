"use client";

import { useEffect, useState, ReactNode } from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  PanelLeft,
  PanelRight,
  Info,
  TerminalSquare,
} from "lucide-react";

import Spinner from "@cloudscape-design/components/spinner";

import TopNavigation from "./TopNavigation";
import Sidebar from "./Sidebar";

import { useAuth } from "@/providers/AuthProvider";

function formatSegment(segment: string) {
  const value = decodeURIComponent(segment).replace(/-/g, " ");

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function ConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading, error } = useAuth();

  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(true);

  const segments = pathname.split("/").filter(Boolean);

  useEffect(() => {
    if (!loading && !user && !error) {
      router.replace("/login");
    }
  }, [loading, user, error, router]);

  if (error) {
    return (
      <div className="session-loading">
        Unable to connect to the backend.
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="session-loading">
        <Spinner size="large" />
      </div>
    );
  }

  return (
    <div className="aws-console">

      <TopNavigation />

      <div className="breadcrumb-bar">

        <button
          className="navigation-toggle"
          aria-label="Toggle navigation"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          <PanelLeft size={17} />
        </button>

        <div className="breadcrumb-links">

          <Link href="/dashboard">Route 53</Link>

          {segments.map((segment, index) => {
            const last = index === segments.length - 1;

            const href =
              "/" + segments.slice(0, index + 1).join("/");

            return (
              <span
                className="breadcrumb-item"
                key={href}
              >
                <span className="breadcrumb-separator">/</span>

                {last ? (
                  <span>{formatSegment(segment)}</span>
                ) : (
                  <Link href={href}>
                    {formatSegment(segment)}
                  </Link>
                )}
              </span>
            );
          })}
        </div>

        <div className="breadcrumb-tools">
          <PanelRight size={17} />
          <Info size={17} />
          <TerminalSquare size={17} />
        </div>
      </div>

      <div className="console-body">

        {sidebarOpen && (
          <Sidebar onClose={() => setSidebarOpen(false)} />
        )}

        <main className="console-content">
          {children}
        </main>

      </div>
    </div>
  );
}