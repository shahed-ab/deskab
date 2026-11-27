import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Shield,
  Sliders,
  AlertTriangle,
  Moon,
  Sun,
  Monitor,
  Camera,
  Check,
  AlertCircle,
  Loader2,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  CreditCard,
  Crown,
} from "lucide-react";
import {
  createCheckoutSessionApi,
  createCustomerPortalApi,
  getSubscriptionStatusApi,
  SubscriptionStatus,
} from "@/lib/api/payment";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTheme } from "@/lib/theme/ThemeContext";
import {
  getUserProfileApi,
  updateUserProfileApi,
  uploadAvatarApi,
  changePasswordApi,
  updatePreferencesApi,
  deleteAllDocumentsApi,
  deleteAccountApi,
  UserProfile,
} from "@/lib/api/settings";

type TabId = "profile" | "security" | "billing" | "preferences" | "danger";

interface TabItem {
  id: TabId;
  label: string;
  icon: typeof User;
}

const tabs: TabItem[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Shield },
  { id: "billing", label: "Billing & Plans", icon: CreditCard },
  { id: "preferences", label: "Preferences", icon: Sliders },
  { id: "danger", label: "Danger zone", icon: AlertTriangle },
];

const TIMEZONES = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "America/New_York", label: "Eastern Time (US & Canada) - America/New_York" },
  { value: "America/Chicago", label: "Central Time (US & Canada) - America/Chicago" },
  { value: "America/Denver", label: "Mountain Time (US & Canada) - America/Denver" },
  { value: "America/Los_Angeles", label: "Pacific Time (US & Canada) - America/Los_Angeles" },
  { value: "Europe/London", label: "London, Dublin (GMT / BST) - Europe/London" },
  { value: "Europe/Paris", label: "Paris, Berlin, Rome (CET) - Europe/Paris" },
  { value: "Asia/Tokyo", label: "Tokyo, Osaka (JST) - Asia/Tokyo" },
  { value: "Asia/Singapore", label: "Singapore (SGT) - Asia/Singapore" },
  { value: "Australia/Sydney", label: "Sydney, Melbourne (AEST) - Australia/Sydney" },
];

export const SettingsPage: React.FC = () => {
  const { user: authUser, accessToken, logout, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState<UserProfile | null>(null);

  // Profile form state
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Preferences form state
  const [showCitations, setShowCitations] = useState(true);
  const [answerLength, setAnswerLength] = useState<"short" | "balanced" | "detailed">("balanced");
  const [saveHistory, setSaveHistory] = useState(true);
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefSuccess, setPrefSuccess] = useState<string | null>(null);

  // Danger zone state
  const [showDeleteDocsModal, setShowDeleteDocsModal] = useState(false);
  const [deletingDocs, setDeletingDocs] = useState(false);
  const [deleteDocsSuccess, setDeleteDocsSuccess] = useState<string | null>(null);

  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [confirmEmailInput, setConfirmEmailInput] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [dangerError, setDangerError] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Fetch fresh profile on mount
  useEffect(() => {
    if (!accessToken) return;
    const loadProfile = async () => {
      try {
        setLoading(true);
        const data = await getUserProfileApi(accessToken);
        setProfileData(data);
        setName(data.name || "");
        setJobTitle(data.jobTitle || "");
        setDepartment(data.department || "");
        setTimezone(data.timezone || "UTC");
        setShowCitations(data.preferences?.showCitations ?? true);
        setAnswerLength(data.preferences?.answerLength || "balanced");
        setSaveHistory(data.preferences?.saveHistory ?? true);
      } catch (err: unknown) {
        setProfileError(err instanceof Error ? err.message : "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [accessToken]);

  // Check if profile form is dirty
  const isProfileDirty =
    profileData &&
    (name !== profileData.name ||
      jobTitle !== (profileData.jobTitle || "") ||
      department !== (profileData.department || "") ||
      timezone !== (profileData.timezone || "UTC"));

  const handleResetProfile = () => {
    if (!profileData) return;
    setName(profileData.name || "");
    setJobTitle(profileData.jobTitle || "");
    setDepartment(profileData.department || "");
    setTimezone(profileData.timezone || "UTC");
    setProfileError(null);
    setProfileSuccess(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    try {
      setProfileSaving(true);
      setProfileError(null);
      setProfileSuccess(null);
      const updated = await updateUserProfileApi(accessToken, {
        name,
        jobTitle,
        department,
        timezone,
      });
      setProfileData(updated);
      updateUser(updated);
      setProfileSuccess("Profile saved successfully");
      setTimeout(() => setProfileSuccess(null), 3500);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !accessToken) return;

    if (file.size > 1024 * 1024) {
      setProfileError("Avatar file size must be less than 1 MB");
      return;
    }

    try {
      setAvatarUploading(true);
      setProfileError(null);
      const res = await uploadAvatarApi(accessToken, file);
      setProfileData(res.user);
      updateUser(res.user);
      setProfileSuccess("Avatar image uploaded successfully");
      setTimeout(() => setProfileSuccess(null), 3500);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : "Failed to upload avatar");
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return;
    }

    try {
      setPasswordSaving(true);
      await changePasswordApi(accessToken, {
        currentPassword,
        newPassword,
      });
      setPasswordSuccess("Your password has been changed securely");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(null), 4000);
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSavePreferences = async (overrides?: {
    showCitations?: boolean;
    answerLength?: "short" | "balanced" | "detailed";
    saveHistory?: boolean;
  }) => {
    if (!accessToken) return;
    try {
      setPrefSaving(true);
      const payload = {
        showCitations: overrides?.showCitations ?? showCitations,
        answerLength: overrides?.answerLength ?? answerLength,
        saveHistory: overrides?.saveHistory ?? saveHistory,
      };
      const res = await updatePreferencesApi(accessToken, payload);
      setProfileData(res.user);
      updateUser(res.user);
      setPrefSuccess("Preferences updated successfully");
      setTimeout(() => setPrefSuccess(null), 3000);
    } catch {
      // ignore
    } finally {
      setPrefSaving(false);
    }
  };

  const handleDeleteAllDocs = async () => {
    if (!accessToken) return;
    try {
      setDeletingDocs(true);
      setDangerError(null);
      const res = await deleteAllDocumentsApi(accessToken);
      setShowDeleteDocsModal(false);
      setDeleteDocsSuccess(res.message);
      setTimeout(() => setDeleteDocsSuccess(null), 5000);
    } catch (err: unknown) {
      setDangerError(err instanceof Error ? err.message : "Failed to delete documents");
    } finally {
      setDeletingDocs(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!accessToken) return;
    try {
      setDeletingAccount(true);
      setDangerError(null);
      await deleteAccountApi(accessToken, confirmEmailInput);
      setShowDeleteAccountModal(false);
      await logout();
      window.location.href = "/";
    } catch (err: unknown) {
      setDangerError(err instanceof Error ? err.message : "Failed to delete account");
    } finally {
      setDeletingAccount(false);
    }
  };

  // Stripe Billing & Subscription State
  const [subStatus, setSubStatus] = useState<SubscriptionStatus | null>(null);
  const [billingActionLoading, setBillingActionLoading] = useState<boolean>(false);

  useEffect(() => {
    if (activeTab === "billing" && accessToken) {
      getSubscriptionStatusApi(accessToken)
        .then((data) => setSubStatus(data))
        .catch(() => {});
    }
  }, [activeTab, accessToken]);

  const handleManageBilling = async () => {
    if (!accessToken) return;
    try {
      setBillingActionLoading(true);
      const { url } = await createCustomerPortalApi(accessToken);
      if (url) window.location.href = url;
    } catch {
      alert("Unable to open billing portal. No active Stripe subscription found yet.");
    } finally {
      setBillingActionLoading(false);
    }
  };

  const handleUpgradeFromSettings = async () => {
    if (!accessToken) return;
    try {
      setBillingActionLoading(true);
      const { url } = await createCheckoutSessionApi(accessToken, "pro", "monthly");
      if (url) window.location.href = url;
    } catch {
      alert("Failed to initiate Stripe checkout.");
    } finally {
      setBillingActionLoading(false);
    }
  };

  const userEmail = profileData?.email || authUser?.email || "alex.morgan@deskab.com";
  const userInitials = (profileData?.name || authUser?.name || "Alex Morgan")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 max-w-4xl transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your account profile, preferences, theme mode, and workspace security.
          </p>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading profile...</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 sm:gap-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setProfileError(null);
              setProfileSuccess(null);
              setPasswordError(null);
              setPasswordSuccess(null);
            }}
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

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {profileSuccess && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium animate-fadeIn">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-medium animate-fadeIn">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          {/* Avatar Section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs transition-colors">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">Profile Photo</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Upload a clear picture to identify you across citations and team threads.
            </p>

            <div className="flex items-center gap-5">
              <div className="relative group">
                <div className="h-20 w-20 rounded-full overflow-hidden bg-indigo-100 dark:bg-indigo-950/60 border-2 border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-xl shadow-xs">
                  {profileData?.avatarUrl ? (
                    <img
                      src={profileData.avatarUrl}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{userInitials}</span>
                  )}
                </div>
                {avatarUploading && (
                  <div className="absolute inset-0 bg-slate-900/60 rounded-full flex items-center justify-center">
                    <Loader2 className="h-6 w-6 text-white animate-spin" />
                  </div>
                )}
              </div>

              <div>
                <input
                  type="file"
                  ref={avatarInputRef}
                  accept="image/png,image/jpeg,image/gif"
                  className="hidden"
                  onChange={handleAvatarFileSelected}
                />
                <button
                  type="button"
                  disabled={avatarUploading}
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{avatarUploading ? "Uploading..." : "Change avatar"}</span>
                </button>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                  JPG, GIF or PNG. Max size 1 MB.
                </p>
              </div>
            </div>
          </div>

          {/* Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5 transition-colors"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">Personal Information</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Update your contact details and display information.
                </p>
              </div>
              {isProfileDirty && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Unsaved changes
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
              </div>

              {/* Email (Read-only) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email address
                  </label>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Lock className="h-2.5 w-2.5" /> Read-only
                  </span>
                </div>
                <input
                  type="email"
                  disabled
                  value={userEmail}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-3.5 py-2 text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed select-none"
                />
              </div>

              {/* Job Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Job Title
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. CX Lead / Admin"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
              </div>

              {/* Department */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Customer Support"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
              </div>

              {/* Timezone */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Used for formatting timestamps in conversation audit logs and analytics.
                </p>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={!isProfileDirty || profileSaving}
                onClick={handleResetProfile}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isProfileDirty || profileSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40 transition-colors"
              >
                {profileSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Save changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === "security" && (
        <div className="space-y-6">
          {passwordSuccess && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium animate-fadeIn">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-medium animate-fadeIn">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          {/* Change Password Card */}
          <form
            onSubmit={handleChangePassword}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5 transition-colors"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Change Password</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ensure your account uses a secure password with at least 8 characters.
              </p>
            </div>

            <div className="space-y-4 max-w-md">
              {/* Current Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-10 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showCurrentPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  New password
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters (letters & numbers)"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-10 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showNewPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-type new password"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-10 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showConfirmPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={passwordSaving || !currentPassword || !newPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40 transition-colors"
              >
                {passwordSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Updating password...
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Update password
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Security Health Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">Security Health</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified security attributes for your personal tenant workspace.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Database Isolation
                  </span>
                  <p className="text-[11px] text-slate-400">Scoped strictly by userId</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800">
                  Enforced
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Password Cryptography
                  </span>
                  <p className="text-[11px] text-slate-400">bcrypt salt rounds: 10</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800">
                  Active
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    JWT Session Revocation
                  </span>
                  <p className="text-[11px] text-slate-400">Token version verification</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800">
                  Enabled
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Two-Factor Auth (2FA)
                  </span>
                  <p className="text-[11px] text-slate-400">Authenticator app TOTP</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  Coming soon
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Billing & Subscription Tab */}
      {activeTab === "billing" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      Current Subscription
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                      {subStatus?.plan === "pro" ? "Pro Plan" : "Free Beta"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {subStatus?.plan === "pro"
                      ? "10 GB Storage • Priority High-Speed Vector Retrieval • Active"
                      : "500 MB Storage • Atlas Vector Search • Standard Priority"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {subStatus?.plan === "pro" ? (
                  <button
                    type="button"
                    onClick={handleManageBilling}
                    disabled={billingActionLoading}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {billingActionLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" />
                    )}
                    Manage in Stripe Portal
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUpgradeFromSettings}
                    disabled={billingActionLoading}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {billingActionLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Crown className="h-3.5 w-3.5" />
                    )}
                    Upgrade to Pro ($29/mo)
                  </button>
                )}
              </div>
            </div>

            {/* Plan Perks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">
                  Storage Quota
                </span>
                <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {subStatus?.plan === "pro" ? "10 GB" : "500 MB"}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Auto-synced vector chunks</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">
                  Retrieval Speed
                </span>
                <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {subStatus?.plan === "pro" ? "Sub-second Priority" : "Standard"}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Atlas dense vector search</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">
                  Billing Gateway
                </span>
                <p className="text-lg font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-indigo-600" /> Stripe Secure
                </p>
                <p className="text-xs text-slate-500 mt-0.5">PCI-DSS Level 1 compliant</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === "preferences" && (
        <div className="space-y-6">
          {prefSuccess && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium animate-fadeIn">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{prefSuccess}</span>
            </div>
          )}

          {/* Theme Mode Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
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

          {/* RAG & Answer Settings Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                  RAG & Answer Generation
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tune how responses are retrieved, cited, and formatted by the LLM engine.
                </p>
              </div>
              {prefSaving && (
                <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </div>
              )}
            </div>

            {/* Citations Toggle */}
            <div className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="max-w-md">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Show citations in answers
                </span>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Display interactive citation chips and direct document page references alongside generated responses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !showCitations;
                  setShowCitations(next);
                  handleSavePreferences({ showCitations: next });
                }}
                className={cn(
                  "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                  showCitations ? "bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                    showCitations ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            {/* Answer Length */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Answer Length
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: "short",
                    title: "Short",
                    desc: "Concise answers focused directly on the key fact.",
                  },
                  {
                    id: "balanced",
                    title: "Balanced",
                    desc: "Standard thorough explanation with background context.",
                  },
                  {
                    id: "detailed",
                    title: "Detailed",
                    desc: "Exhaustive response covering nuances and edge cases.",
                  },
                ].map((len) => (
                  <button
                    key={len.id}
                    type="button"
                    onClick={() => {
                      const next = len.id as "short" | "balanced" | "detailed";
                      setAnswerLength(next);
                      handleSavePreferences({ answerLength: next });
                    }}
                    className={cn(
                      "p-3.5 rounded-xl border text-left transition-all",
                      answerLength === len.id
                        ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold">{len.title}</span>
                      {answerLength === len.id && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">{len.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Save History Toggle */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="max-w-md">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Save chat history
                </span>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Automatically preserve questions, generated answers, and citations in your History archive.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !saveHistory;
                  setSaveHistory(next);
                  handleSavePreferences({ saveHistory: next });
                }}
                className={cn(
                  "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                  saveHistory ? "bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                    saveHistory ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Danger Zone Tab */}
      {activeTab === "danger" && (
        <div className="space-y-6">
          {deleteDocsSuccess && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium animate-fadeIn">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{deleteDocsSuccess}</span>
            </div>
          )}

          {dangerError && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-medium animate-fadeIn">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
              <span>{dangerError}</span>
            </div>
          )}

          {/* Delete All Documents */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900/60 p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-red-600 dark:text-red-400">
                  Delete all documents
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-xl">
                  Permanently deletes all uploaded source documents, their chunked passages, and dense Atlas vector embeddings. Citations in historical threads will be preserved as snapshot text.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDangerError(null);
                  setShowDeleteDocsModal(true);
                }}
                className="self-start sm:self-auto rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors whitespace-nowrap"
              >
                Delete all documents
              </button>
            </div>
          </div>

          {/* Delete Account */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900/60 p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-red-600 dark:text-red-400">
                  Delete account
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-xl">
                  Permanently delete your DeskAB account, all documents, vectors, conversations, message threads, and personal preferences. This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDangerError(null);
                  setConfirmEmailInput("");
                  setShowDeleteAccountModal(true);
                }}
                className="self-start sm:self-auto rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 shadow-sm transition-colors whitespace-nowrap"
              >
                Delete account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Documents Modal */}
      {showDeleteDocsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 transition-colors">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete all documents?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">This action is permanent.</p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to delete all uploaded knowledge base files and vector chunks? Your documents will no longer be available for semantic retrieval or questions.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteDocsModal(false)}
                disabled={deletingDocs}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAllDocs}
                disabled={deletingDocs}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 shadow-sm transition-colors disabled:opacity-50"
              >
                {deletingDocs ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Confirm Delete All"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal (Requires Email Typing) */}
      {showDeleteAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 transition-colors">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete account</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Permanent data wipe</p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This action cannot be undone. To verify your intent, please type your account email (
              <span className="font-semibold text-slate-800 dark:text-slate-200">{userEmail}</span>) below:
            </p>

            <div className="mt-4">
              <input
                type="email"
                value={confirmEmailInput}
                onChange={(e) => setConfirmEmailInput(e.target.value)}
                placeholder={userEmail}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 transition-colors"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteAccountModal(false)}
                disabled={deletingAccount}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={
                  deletingAccount ||
                  confirmEmailInput.trim().toLowerCase() !== userEmail.trim().toLowerCase()
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deletingAccount ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Wiping account...
                  </>
                ) : (
                  "Permanently Delete Account"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
