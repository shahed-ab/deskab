import React, { useState } from "react";
import { User, Shield, Sliders, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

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

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your account profile, preferences, and workspace security.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors",
              activeTab === tab.id
                ? "border-indigo-600 text-indigo-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-semibold text-slate-900 capitalize mb-1">{activeTab} Settings</h3>
        <p className="text-xs text-slate-500">
          Settings options for {activeTab} will be configured here.
        </p>
      </div>
    </div>
  );
};
