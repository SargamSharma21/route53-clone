"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  isNew?: boolean;
}

const mainItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Hosted zones", href: "/hosted-zones" },
  { label: "Health checks", href: "/health-checks" },
  { label: "Profiles", href: "/profiles" },
];

const groups = [
  {
    title: "Global Resolver",
    items: [
      {
        label: "Global resolvers",
        href: "/global-resolvers",
        isNew: true,
      },
      {
        label: "Shared DNS views",
        href: "/shared-dns-views",
        isNew: true,
      },
    ],
  },
  {
    title: "VPC Resolver",
    items: [
      { label: "VPCs", href: "/vpcs" },
      { label: "Inbound endpoints", href: "/inbound-endpoints" },
      { label: "Outbound endpoints", href: "/outbound-endpoints" },
      { label: "Rules", href: "/rules" },
      { label: "Query logging", href: "/query-logging" },
      { label: "Outposts", href: "/outposts" },
    ],
  },
  {
    title: "Domains",
    items: [
      { label: "Registered domains", href: "/registered-domains" },
      { label: "Requests", href: "/requests" },
    ],
  },
  {
    title: "Traffic flow",
    items: [
      { label: "Traffic policies", href: "/traffic-policies" },
      { label: "Policy records", href: "/policy-records" },
    ],
  },
];

export default function Sidebar({
  onClose,
}: {
  onClose: () => void;
}) {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState<string[]>([]);

  function toggleGroup(title: string) {
    setCollapsed((previous) =>
      previous.includes(title)
        ? previous.filter((item) => item !== title)
        : [...previous, title]
    );
  }

  function renderItem(item: NavItem) {
    const active =
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`);

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`sidebar-link ${active ? "active" : ""}`}
      >
        {item.label}

        {item.isNew && (
          <span className="new-label">New</span>
        )}
      </Link>
    );
  }

  return (
    <aside className="aws-sidebar">
      <div className="sidebar-heading">
        <Link href="/dashboard">Route 53</Link>

        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <ChevronLeft size={18} />
        </button>
      </div>

      <nav aria-label="Route 53 navigation">
        <div className="sidebar-main-links">
          {mainItems.map(renderItem)}
        </div>

        {groups.map((group) => {
          const isCollapsed = collapsed.includes(group.title);

          return (
            <div
              className="sidebar-group"
              key={group.title}
            >
              <button
                className="sidebar-group-heading"
                aria-expanded={!isCollapsed}
                onClick={() => toggleGroup(group.title)}
              >
                {isCollapsed ? (
                  <ChevronRight size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}

                {group.title}
              </button>

              {!isCollapsed && (
                <div className="sidebar-group-links">
                  {group.items.map(renderItem)}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}