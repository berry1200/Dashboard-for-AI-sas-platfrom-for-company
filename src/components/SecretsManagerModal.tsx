import React, { useState } from "react";
import { 
  Key, 
  RefreshCw, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Copy, 
  Plus, 
  Trash2, 
  X, 
  Clock,
  Sparkles,
  Lock
} from "lucide-react";
import type { ApiKeySecret } from "../types";
import { LocalStore } from "../lib/storage";

interface SecretsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogEvent?: (msg: string, level: "success" | "warn" | "error" | "info") => void;
}

export const SecretsManagerModal: React.FC<SecretsManagerModalProps> = ({
  isOpen,
  onClose,
  onLogEvent,
}) => {
  const [keys, setKeys] = useState<ApiKeySecret[]>(() => LocalStore.getApiKeys());
  const [isRotating, setIsRotating] = useState<string | null>(null);
  const [rotatedSuccessKey, setRotatedSuccessKey] = useState<ApiKeySecret | null>(null);
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // New key form
  const [newName, setNewName] = useState("");
  const [newService, setNewService] = useState<ApiKeySecret["service"]>("OpenAI");
  const [newEnvVar, setNewEnvVar] = useState("CUSTOM_API_KEY");
  const [newRawVal, setNewRawVal] = useState("");

  if (!isOpen) return null;

  const handleRotate = (keyItem: ApiKeySecret) => {
    setIsRotating(keyItem.id);
    setTimeout(() => {
      const updated = LocalStore.rotateApiKey(keyItem.id);
      setKeys(LocalStore.getApiKeys());
      setIsRotating(null);
      if (updated) {
        setRotatedSuccessKey(updated);
        if (onLogEvent) {
          onLogEvent(`Zero-downtime rotation completed for ${updated.name}`, "success");
        }
      }
    }, 600);
  };

  const handleAddNewKey = () => {
    if (!newName.trim() || !newRawVal.trim()) return;

    const masked = `${newRawVal.slice(0, 6)}...${newRawVal.slice(-4)}`;
    const newRecord: ApiKeySecret = {
      id: `key_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: newName.trim(),
      service: newService,
      envVarName: newEnvVar.trim() || `${newService.toUpperCase().replace(/\s+/g, "_")}_KEY`,
      maskedValue: masked,
      environment: "production",
      createdAt: Date.now(),
      expiresAt: Date.now() + 90 * 86400000,
      lastRotatedAt: Date.now(),
      status: "active",
      autoRotate: false,
    };

    LocalStore.addApiKey(newRecord);
    setKeys(LocalStore.getApiKeys());
    setIsAdding(false);
    setNewName("");
    setNewRawVal("");
  };

  const handleDeleteKey = (id: string) => {
    LocalStore.deleteApiKey(id);
    setKeys(LocalStore.getApiKeys());
  };

  const handleCopyEnvConfig = () => {
    const lines = keys.map((k) => `${k.envVarName}="${k.maskedValue.replace(/\*/g, "x")}"`).join("\n");
    navigator.clipboard.writeText(lines);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2500);
  };

  const getDaysRemaining = (expiresAt: number) => {
    const diff = expiresAt - Date.now();
    return Math.round(diff / 86400000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-6 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                API Key & Secret Rotation Simulator
              </h3>
              <p className="text-xs text-slate-500">
                Manage LLM provider credentials, monitor expiration counters, and execute zero-downtime rotation workflows.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Keys List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-purple-500" />
              Registered Platform Secrets ({keys.length})
            </h4>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyEnvConfig}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedEnv ? "Copied .env!" : "Copy .env Map"}</span>
              </button>
              {!isAdding && (
                <button
                  onClick={() => setIsAdding(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Key</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 scrollbar-thin">
            {keys.map((k) => {
              const daysLeft = getDaysRemaining(k.expiresAt);
              const isExpired = daysLeft <= 0;
              const isExpSoon = daysLeft > 0 && daysLeft <= 20;

              return (
                <div
                  key={k.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{k.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                        {k.service}
                      </span>
                      {isExpired ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          EXPIRED
                        </span>
                      ) : isExpSoon ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {daysLeft}d left
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          Active ({daysLeft}d)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{k.envVarName}:</span>
                      <span className="bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded text-[11px]">
                        {k.maskedValue}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      onClick={() => handleRotate(k)}
                      disabled={isRotating === k.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-600 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition-colors"
                      title="Trigger zero-downtime rotation"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-purple-600 dark:text-purple-400 ${isRotating === k.id ? "animate-spin" : ""}`} />
                      <span>Rotate Key</span>
                    </button>
                    <button
                      onClick={() => handleDeleteKey(k.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Key Form */}
        {isAdding && (
          <div className="p-4 rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/60 space-y-3 animate-in fade-in">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              Register API Credential
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Credential Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Groq Fast Llama API Key"
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Service Provider
                </label>
                <select
                  value={newService}
                  onChange={(e) => setNewService(e.target.value as any)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="OpenAI">OpenAI</option>
                  <option value="Anthropic">Anthropic</option>
                  <option value="Google Gemini">Google Gemini</option>
                  <option value="BetterStack">BetterStack</option>
                  <option value="Sentry DSN">Sentry DSN</option>
                  <option value="PostgreSQL">PostgreSQL</option>
                  <option value="Redis">Redis</option>
                  <option value="Custom API">Custom API</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Environment Variable Name
                </label>
                <input
                  type="text"
                  value={newEnvVar}
                  onChange={(e) => setNewEnvVar(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Secret Token Value
                </label>
                <input
                  type="password"
                  value={newRawVal}
                  onChange={(e) => setNewRawVal(e.target.value)}
                  placeholder="sk-..."
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleAddNewKey}
                disabled={!newName.trim() || !newRawVal.trim()}
                className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
              >
                Save Credential
              </button>
            </div>
          </div>
        )}

        {/* Success Banner */}
        {rotatedSuccessKey && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Rotation Complete: {rotatedSuccessKey.name}</span>
            </div>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-mono">
              New Token: {rotatedSuccessKey.maskedValue} (Valid for 90 days)
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
