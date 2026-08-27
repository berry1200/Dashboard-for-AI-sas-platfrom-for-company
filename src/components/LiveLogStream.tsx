import React, { useState, useEffect, useRef } from "react";
import { 
  Radio, 
  Search, 
  Trash2, 
  Pause, 
  Play, 
  Terminal, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Info,
  Clock,
  Layers
} from "lucide-react";
import type { LogStreamEvent } from "../types";
import { LocalStore } from "../lib/storage";

interface LiveLogStreamProps {
  events: LogStreamEvent[];
  onClear: () => void;
}

export const LiveLogStream: React.FC<LiveLogStreamProps> = ({ events, onClear }) => {
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const streamEndRef = useRef<HTMLDivElement>(null);

  const filteredEvents = events.filter((e) => {
    if (filterLevel !== "all" && e.level !== filterLevel) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        e.message.toLowerCase().includes(q) ||
        e.source.toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Live Ingestion & Worker Telemetry Stream</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            </h3>
            <p className="text-xs text-slate-500">
              Real-time ticker of HTTP health pings, Helicone LLM proxy routing, Sentry exceptions, and automated daemon sweeps.
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              isPaused
                ? "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? "Resume Stream" : "Pause"}</span>
          </button>
          <button
            onClick={onClear}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            title="Clear stream logs"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter logs by keyword, endpoint, model or error..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {(["all", "success", "warn", "error", "info"] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setFilterLevel(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                filterLevel === lvl
                  ? "bg-slate-900 text-white dark:bg-indigo-600"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Stream Terminal Window */}
      <div className="p-3 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs max-h-72 overflow-y-auto space-y-2 scrollbar-thin border border-slate-800 shadow-inner">
        {filteredEvents.length === 0 ? (
          <div className="py-8 text-center text-slate-500 flex flex-col items-center justify-center gap-1.5">
            <Terminal className="w-5 h-5" />
            <span>Listening for real-time telemetry events...</span>
          </div>
        ) : (
          filteredEvents.map((evt) => {
            const timeStr = new Date(evt.timestamp).toLocaleTimeString();
            return (
              <div
                key={evt.id}
                className="flex items-start gap-2.5 py-1 px-1.5 rounded hover:bg-slate-900/80 transition-colors border-l-2 pl-2"
                style={{
                  borderColor:
                    evt.level === "error"
                      ? "#f43f5e"
                      : evt.level === "warn"
                      ? "#f59e0b"
                      : evt.level === "success"
                      ? "#10b981"
                      : "#38bdf8",
                }}
              >
                <span className="text-slate-500 text-[11px] shrink-0">{timeStr}</span>
                <span className={`px-1.5 py-0.2 rounded text-[10px] uppercase font-bold shrink-0 ${
                  evt.level === "error"
                    ? "bg-rose-950 text-rose-300"
                    : evt.level === "warn"
                    ? "bg-amber-950 text-amber-300"
                    : evt.level === "success"
                    ? "bg-emerald-950 text-emerald-300"
                    : "bg-blue-950 text-blue-300"
                }`}>
                  {evt.type}
                </span>
                <span className="text-slate-400 font-semibold shrink-0">[{evt.source}]:</span>
                <span className="text-slate-200 flex-1 break-all">{evt.message}</span>
                {evt.latencyMs !== undefined && (
                  <span className="text-slate-400 text-[11px] shrink-0">{evt.latencyMs}ms</span>
                )}
              </div>
            );
          })
        )}
        <div ref={streamEndRef} />
      </div>
    </div>
  );
};
