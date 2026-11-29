"use client";

import { useEffect, useState } from "react";

interface NavGroup {
  title: string;
  items: Array<{ id: string; label: string }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Getting Started",
    items: [
      { id: "quickstart", label: "1. Quick Start" },
      { id: "github-app", label: "2. GitHub App Setup" },
    ],
  },
  {
    title: "API Reference",
    items: [
      { id: "api", label: "3. Endpoints & Auth" },
      { id: "fields", label: "Response Fields" },
    ],
  },
  {
    title: "Integration",
    items: [
      { id: "examples", label: "4. Code Examples" },
      { id: "outgoing-webhooks", label: "Outgoing Webhooks" },
    ],
  },
];

const ALL_IDS = NAV_GROUPS.flatMap((g) => g.items.map((item) => item.id));

export function DocsSidebar() {
  const [activeId, setActiveId] = useState<string>("quickstart");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const elements = ALL_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -60% 0px", threshold: 0.05 }
    );

    for (const el of elements) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Mobile jump bar */}
      <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-4 border-b border-zinc-800/80">
        {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={() => setActiveId(item.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
              activeId === item.id
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
            }`}
          >
            {item.label}
          </a>
        ))}
      </div>

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block">
        <nav
          aria-label="Documentation navigation"
          className="sticky top-24 space-y-6 pr-4"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {group.title}
              </div>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={() => setActiveId(item.id)}
                        className={`block rounded-lg px-3 py-1.5 text-sm transition ${
                          isActive
                            ? "bg-emerald-500/10 text-emerald-300 font-medium border-l-2 border-emerald-400"
                            : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70"
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
