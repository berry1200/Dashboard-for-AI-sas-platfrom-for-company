import React from "react";
import { Monitor, Sun, Moon } from "lucide-react";
import { useTheme, type AppearanceMode, type MotionMode } from "../context/ThemeContext";

interface AppearanceControlProps {
  compact?: boolean;
  className?: string;
}

export const AppearanceControl: React.FC<AppearanceControlProps> = ({ compact = false, className = "" }) => {
  const { appearance, setAppearance } = useTheme();

  return (
    <div
      className={`inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs ${className}`}
      role="group"
      aria-label="Appearance Mode"
    >
      {/* System option */}
      <button
        type="button"
        onClick={() => setAppearance("system")}
        title="System Preference"
        aria-pressed={appearance === "system"}
        className={`flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
          appearance === "system"
            ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/90 dark:border-slate-700"
            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
        }`}
      >
        <Monitor className="w-3.5 h-3.5" />
        {!compact && <span className="text-[11px]">System</span>}
      </button>

      {/* Light option */}
      <button
        type="button"
        onClick={() => setAppearance("light")}
        title="Stripe / GitHub Clean Light Mode"
        aria-pressed={appearance === "light"}
        className={`flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
          appearance === "light"
            ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/90 dark:border-slate-700"
            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
        }`}
      >
        <Sun className="w-3.5 h-3.5 text-amber-500" />
        {!compact && <span className="text-[11px]">Light</span>}
      </button>

      {/* Dark option */}
      <button
        type="button"
        onClick={() => setAppearance("dark")}
        title="Dark Mode"
        aria-pressed={appearance === "dark"}
        className={`flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
          appearance === "dark"
            ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/90 dark:border-slate-700"
            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
        }`}
      >
        <Moon className="w-3.5 h-3.5 text-indigo-400" />
        {!compact && <span className="text-[11px]">Dark</span>}
      </button>
    </div>
  );
};

export const AppearanceSettingsPanel: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { appearance, setAppearance, motion, setMotion } = useTheme();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Appearance & Display Settings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize dashboard visual theme, animation, and contrast settings.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-semibold px-2 py-1 rounded-md"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6">
          {/* Appearance Row */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 block">
                Appearance
              </span>
              <span className="text-xs text-slate-500 block">
                Select between Stripe/GitHub Light, Dark, or System Sync.
              </span>
            </div>
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setAppearance("system")}
                className={`p-2 rounded-lg transition-all ${
                  appearance === "system"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200 dark:border-slate-700"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
                title="System"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAppearance("light")}
                className={`p-2 rounded-lg transition-all ${
                  appearance === "light"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200 dark:border-slate-700"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
                title="Light"
              >
                <Sun className="w-4 h-4 text-amber-500" />
              </button>
              <button
                type="button"
                onClick={() => setAppearance("dark")}
                className={`p-2 rounded-lg transition-all ${
                  appearance === "dark"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200 dark:border-slate-700"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
                title="Dark"
              >
                <Moon className="w-4 h-4 text-indigo-400" />
              </button>
            </div>
          </div>

          {/* Preset Theme Info Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Active Theme: {appearance === "light" ? "Stripe / GitHub Clean (Refined Light)" : appearance === "dark" ? "DevOps Obsidian Dark" : "System Adaptive"}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800">
                OPTION 2 APPLIED
              </span>
            </div>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              Crisp off-white workspace canvas (<code className="font-mono bg-white dark:bg-slate-900 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-800">#F8FAFC</code>), elevated white cards with subtle shadow depth, high-contrast slate text, refined indigo interactive accents, and emerald/amber pill tags.
            </p>
          </div>

          {/* Motion Row */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 block">
                  Motion
                </span>
                <span className="text-xs text-slate-500 block">
                  Reduce animation in real-time streaming charts and telemetry pulses.
                </span>
              </div>
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                <button
                  type="button"
                  onClick={() => setMotion("system")}
                  className={`px-3 py-1 rounded-lg font-medium transition-all ${
                    motion === "system"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200 dark:border-slate-700"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  }`}
                >
                  System
                </button>
                <button
                  type="button"
                  onClick={() => setMotion("reduced")}
                  className={`px-3 py-1 rounded-lg font-medium transition-all ${
                    motion === "reduced"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200 dark:border-slate-700"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  }`}
                >
                  Reduced
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
