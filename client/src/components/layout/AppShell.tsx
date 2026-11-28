import React, { useState, useEffect, useRef } from "react";
import { NavLink, Outlet, useNavigate, useLocation, Link } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Clock,
  Settings,
  Search,
  Bell,
  HelpCircle,
  LogOut,
  Bot,
  User,
  Sun,
  Moon,
  Menu,
  X,
  CheckCircle2,
  Database,
  HardDrive,
  Sparkles,
  Keyboard,
  BookOpen,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTheme } from "@/lib/theme/ThemeContext";
import { getDocumentStatsApi } from "@/lib/api/documents";
import { cn } from "@/lib/utils";

export const AppShell: React.FC = () => {
  const { user, accessToken, logout } = useAuth();
  const { actualTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [docCount, setDocCount] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notifications State & Dropdown
  interface NotificationItem {
    id: string;
    title: string;
    description: string;
    time: string;
    read: boolean;
    type: "system" | "quota" | "welcome";
  }

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "1",
      title: "Knowledge Base Ready",
      description: "Atlas Vector Search indexing pipeline is active and healthy.",
      time: "5m ago",
      read: false,
      type: "system",
    },
    {
      id: "2",
      title: "Storage Allocation",
      description: "500 MB per-user document quota is ready for uploads.",
      time: "1h ago",
      read: false,
      type: "quota",
    },
    {
      id: "3",
      title: "Welcome to DeskAB",
      description: "Upload your company documents to start asking grounded questions.",
      time: "1d ago",
      read: true,
      type: "welcome",
    },
  ]);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [supportCopied, setSupportCopied] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click or route change
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
      }
      if (helpRef.current && !helpRef.current.contains(event.target as Node)) {
        setHelpOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setNotificationsOpen(false);
    setHelpOpen(false);
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const handleCopySupport = () => {
    navigator.clipboard.writeText("support@deskab.ai");
    setSupportCopied(true);
    setTimeout(() => setSupportCopied(false), 2000);
  };

  useEffect(() => {
    if (!accessToken) return;
    const updateStats = () => {
      getDocumentStatsApi(accessToken)
        .then((stats) => setDocCount(stats.totalDocuments))
        .catch(() => {});
    };
    updateStats();

    window.addEventListener("documentsUpdated", updateStats);
    return () => window.removeEventListener("documentsUpdated", updateStats);
  }, [accessToken, location.pathname]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navigationItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    {
      name: "Documents",
      href: "/documents",
      icon: FileText,
      badge: docCount !== null ? `${docCount}` : undefined,
    },
    { name: "Chat", href: "/chat", icon: MessageSquare },
    { name: "History", href: "/history", icon: Clock },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Logo & Product Badge */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <Link
            to="/"
            className="flex items-center gap-2.5 group hover:opacity-90 transition-opacity"
            title="Go to Landing Page"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm group-hover:bg-indigo-700 transition-colors">
              <Bot className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              DeskAB
            </span>
          </Link>
          <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
            AI DOCOPS
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="mt-4 px-3 space-y-1">
          {navigationItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <item.icon
                      className={cn(
                        "h-4 w-4",
                        isActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        isActive
                          ? "bg-indigo-500 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User Card & Logout */}
      <div className="border-t border-slate-100 dark:border-slate-800 p-3">
        <div className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white font-medium text-sm">
              <User className="h-4 w-4" />
            </div>
            <div className="text-left overflow-hidden">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user?.name || "Support Lead"}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {user?.jobTitle || user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Log out"
            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Desktop Sidebar (visible on lg+) */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors duration-200">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer (visible on < lg when open) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Drawer container */}
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-50">
            <div className="absolute top-4 right-4 z-10">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 flex-shrink-0 flex items-center justify-between px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors duration-200">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Search Input (Responsive width) */}
            <div className="relative w-48 sm:w-72 md:w-80 lg:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Search docs, chat..."
                className="w-full pl-9 pr-4 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Dark / Light Mode Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              title={actualTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {actualTheme === "dark" ? (
                <Sun className="h-5 w-5 text-amber-400" />
              ) : (
                <Moon className="h-5 w-5 text-slate-600" />
              )}
            </button>

            {/* Notifications Popover */}
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setHelpOpen(false);
                }}
                className={cn(
                  "relative text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
                  notificationsOpen && "bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400"
                )}
                title="Notifications"
                aria-label="View notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-fadeIn">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                        >
                          Mark all as read
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={clearNotifications}
                          className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-[320px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="py-8 px-4 text-center">
                        <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                        <p className="text-sm font-medium text-slate-900 dark:text-white">All caught up!</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">No notifications at this time.</p>
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={cn(
                            "p-3.5 flex items-start gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60",
                            !item.read && "bg-indigo-50/30 dark:bg-indigo-950/20"
                          )}
                        >
                          <div className="mt-0.5 shrink-0">
                            {item.type === "system" && (
                              <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <Database className="h-4 w-4" />
                              </div>
                            )}
                            {item.type === "quota" && (
                              <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                                <HardDrive className="h-4 w-4" />
                              </div>
                            )}
                            {item.type === "welcome" && (
                              <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                                <Sparkles className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {item.title}
                              </p>
                              <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-center">
                    <Link
                      to="/documents"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Manage documents & storage →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Help & Documentation Popover */}
            <div className="relative" ref={helpRef}>
              <button
                type="button"
                onClick={() => {
                  setHelpOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className={cn(
                  "relative text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors hidden sm:inline-flex",
                  helpOpen && "bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400"
                )}
                title="Help & Resources"
                aria-label="View help resources"
              >
                <HelpCircle className="h-5 w-5" />
              </button>

              {helpOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-fadeIn">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">Help & Resources</span>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full">
                      v2.0 Beta
                    </span>
                  </div>

                  <div className="p-4 space-y-4 max-h-[360px] overflow-y-auto text-xs">
                    {/* Quick Guide */}
                    <div className="space-y-2">
                      <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                        Quick Guide
                      </span>
                      <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 space-y-1.5 border border-slate-200/60 dark:border-slate-700/60">
                        <p className="font-medium text-slate-900 dark:text-white">
                          1. Upload in Documents
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                          Drag & drop PDF, DOCX, TXT, or MD files up to 10 MB. Ingestion parses pages and generates embeddings automatically.
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 space-y-1.5 border border-slate-200/60 dark:border-slate-700/60">
                        <p className="font-medium text-slate-900 dark:text-white">
                          2. Grounded Answers with Citations
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                          Click any citation chip [1] in the chat to open the Source Inspector and inspect highlighted text passages.
                        </p>
                      </div>
                    </div>

                    {/* Keyboard Shortcuts */}
                    <div className="space-y-2">
                      <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <Keyboard className="h-3 w-3" /> Keyboard Shortcuts
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                          <span className="text-slate-500">Send message</span>
                          <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border rounded shadow-2xs">Enter</kbd>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                          <span className="text-slate-500">New line</span>
                          <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border rounded shadow-2xs">Shift+↵</kbd>
                        </div>
                      </div>
                    </div>

                    {/* Useful Links */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                        Policies & Support
                      </span>
                      <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <Link
                          to="/privacy"
                          onClick={() => setHelpOpen(false)}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1"
                        >
                          Privacy Policy <ExternalLink className="h-3 w-3" />
                        </Link>
                        <Link
                          to="/terms"
                          onClick={() => setHelpOpen(false)}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1"
                        >
                          Terms of Service <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
                        <span>Need assistance?</span>
                        <button
                          type="button"
                          onClick={handleCopySupport}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {supportCopied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> support@deskab.ai
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shadow-xs">
              <span>{user?.name?.[0] || "A"}</span>
            </div>
          </div>
        </header>

        {/* Dynamic Page Outlet */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
