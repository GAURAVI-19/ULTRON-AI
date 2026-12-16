"use client";

import type { ActivityItem } from "@/lib/ultron/types";
import { IconActivity } from "./icons";

interface RecentActivityPanelProps {
  activities: ActivityItem[];
}

const CATEGORY_STYLES: Record<ActivityItem["category"], string> = {
  system: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
  chat: "border-violet-400/30 bg-violet-500/15 text-violet-200",
  voice: "border-cyan-300/35 bg-gradient-to-r from-violet-500/20 to-cyan-400/20 text-cyan-100",
  action: "border-slate-400/25 bg-[#111A2E] text-[#F1F5F9]",
  settings: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  memory: "border-indigo-400/30 bg-indigo-500/15 text-indigo-200",
};

export function RecentActivityPanel({ activities }: RecentActivityPanelProps) {
  return (
    <section
      aria-label="Recent Activity"
      className="glass-panel flex flex-col rounded-3xl p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-400/10 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
            <IconActivity className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#F1F5F9]">
              Recent Activity
            </h2>
            <p className="text-[11px] text-[#94A3B8]">Local session event telemetry</p>
          </div>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
          {activities.length} events
        </span>
      </div>

      <ul className="ultron-scroll mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
        {activities.map((item) => (
          <li
            key={item.id}
            className="rounded-2xl border border-slate-400/10 bg-[#111A2E]/75 p-3.5 transition-colors hover:border-violet-400/25"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${CATEGORY_STYLES[item.category]}`}
              >
                {item.category}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-slate-500">
                {item.timestamp}
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-[#F1F5F9]">{item.title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#94A3B8]">
              {item.detail}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
