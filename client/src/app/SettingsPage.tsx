import React, { useState } from "react";
import { User, Shield, Sliders, AlertTriangle, Moon, Sun, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme/ThemeContext";

type TabId = "profile" | "security" | "preferences" | "danger";

interface TabItem {
  id: TabId;
  label: string;
  icon: typeof User;
}

const tabs: TabItem[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Shield },
  { id: "preferences", label: "Preferences", icon: Sliders },
  { id: "danger", label: "Danger zone", icon: AlertTriangle },
];

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6 max-w-4xl transition-colors duration-200">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your account profile, preferences, theme mode, and workspace security.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 sm:gap-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
              activeTab === tab.id
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6 transition-colors">
        {activeTab === "preferences" ? (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">Appearance & Theme</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose how DeskAB looks for you. Select a light or dark theme, or sync with your system.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Light */}
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={cn(
                  "flex items-center gap-3 p-4 rounded-xl border transition-all text-left",
                  theme === "light"
                    ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                )}
              >
                <div className="p-2 rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Sun className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold">Light Mode</h4>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Classic bright look</p>
                </div>
              </button>

              {/* Dark */}
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={cn(
                  "flex items-center gap-3 p-4 rounded-xl border transition-all text-left",
                  theme === "dark"
                    ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                )}
              >
                <div className="p-2 rounded-lg bg-slate-800 text-slate-200 dark:bg-slate-700">
                  <Moon className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold">Dark Mode</h4>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Easy on the eyes</p>
                </div>
              </button>

              {/* System */}
              <button
                type="button"
                onClick={() => setTheme("system")}
                className={cn(
                  "flex items-center gap-3 p-4 rounded-xl border transition-all text-left",
                  theme === "system"
                    ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                )}
              >
                <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Monitor className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold">System Default</h4>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Matches OS settings</p>
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white capitalize mb-1">{activeTab} Settings</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Settings options for {activeTab} will be configured here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
