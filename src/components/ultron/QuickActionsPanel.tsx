"use client";

import { IconBolt } from "./icons";

export interface QuickActionItem {
  id: string;
  label: string;
  description: string;
  onTrigger: () => void;
}

interface QuickActionsPanelProps {
  actions: QuickActionItem[];
}

export function QuickActionsPanel({ actions }: QuickActionsPanelProps) {
  return (
    <section
      aria-label="Quick Actions"
      className="glass-panel rounded-3xl p-5 sm:p-6"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-400/10 pb-3.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
          <IconBolt className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#F1F5F9]">
            Quick Actions
          </h2>
          <p className="text-[11px] text-[#94A3B8]">
            Instant local command triggers
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            onClick={action.onTrigger}
            className="group rounded-2xl border border-slate-400/15 bg-[#111A2E]/80 p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/35 hover:bg-gradient-to-br hover:from-violet-500/15 hover:to-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F1F5F9] group-hover:text-cyan-200">
                {action.label}
              </span>
              <span
                aria-hidden="true"
                className="font-mono text-[11px] text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300"
              >
                →
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
              {action.description}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
