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
import ConsoleFooter from "./ConsoleFooter";

import { useAuth } from "@/providers/AuthProvider";
import { useZone } from "@/hooks/useZones";

interface Breadcrumb {
  label: string;
  href?: string;
}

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

  const isHostedZonePage = segments[0] === "hosted-zones";

  const zoneId =
    isHostedZonePage &&
    segments.length >= 2 &&
    segments[1] !== "create"
      ? segments[1]
      : "";

  const zone = useZone(user ? zoneId : "");

  const isRecordForm =
    pathname.endsWith("/records/create") ||
    (
      pathname.includes("/records/") &&
      pathname.endsWith("/edit")
    );

  const breadcrumbs: Breadcrumb[] = [];

  if (isHostedZonePage) {
    breadcrumbs.push({
      label: "Hosted zones",
      href: "/hosted-zones",
    });

    if (segments[1] === "create") {
      breadcrumbs.push({
        label: "Create hosted zone",
      });
    } else if (zoneId) {
      breadcrumbs.push({
        label: zone.data?.domain_name ?? zoneId,
        href: `/hosted-zones/${zoneId}`,
      });

      if (segments[2] === "records") {
        if (segments[3] === "create") {
          breadcrumbs.push({
            label: "Create record",
          });
        } else if (segments[4] === "edit") {
          breadcrumbs.push({
            label: "Edit record",
          });
        }
      } else if (segments[2] === "edit") {
        breadcrumbs.push({
          label: "Edit hosted zone",
        });
      }
    }
  } else {
    segments.forEach((segment, index) => {
      breadcrumbs.push({
        label: formatSegment(segment),
        href: "/" + segments.slice(0, index + 1).join("/"),
      });
    });
  }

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
          aria-expanded={sidebarOpen && !isRecordForm}
          disabled={isRecordForm}
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          <PanelLeft size={17} />
        </button>

        <div className="breadcrumb-links">

          <Link href="/dashboard">Route 53</Link>

          {breadcrumbs.map((breadcrumb, index) => {
            const last = index === breadcrumbs.length - 1;

            return (
              <span
                className="breadcrumb-item"
                key={breadcrumb.href ?? breadcrumb.label}
              >
                <span className="breadcrumb-separator">
                  /
                </span>

                {last || !breadcrumb.href ? (
                  <span aria-current={last ? "page" : undefined}>
                    {breadcrumb.label}
                  </span>
                ) : (
                  <Link href={breadcrumb.href}>
                    {breadcrumb.label}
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

        {sidebarOpen && !isRecordForm && (
          <Sidebar onClose={() => setSidebarOpen(false)} />
        )}

        <main className="console-content">
          {children}
        </main>

      </div>

      <ConsoleFooter />

    </div>
  );
}