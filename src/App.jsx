import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import {
  Activity as ActivityIcon,
  ArrowDownToLine,
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "./AuthContext";
import { API_URL, api, formatIST, istDateKey } from "./api";

const navigation = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/applications", label: "Applications", icon: BriefcaseBusiness },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/analytics", label: "Analytics", icon: TrendingUp },
  { to: "/activity", label: "Activity", icon: ActivityIcon },
];

const titleByPath = {
  "/dashboard": "Overview",
  "/applications": "Applications",
  "/calendar": "Calendar",
  "/analytics": "Analytics",
  "/activity": "Activity",
  "/settings": "Settings",
  "/profile": "Profile",
};

const activityActionText = {
  created: "Added an application for",
  filled: "Marked form filled for",
  not_working: "Flagged link for",
  updated: "Updated application for",
  deleted: "Deleted application for",
  restored: "Restored to pending",
};

const money = (value, currency = "INR") =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: currency === "INR" ? 0 : 1,
      }).format(value);

function describeSession(userAgent = "") {
  const agent = userAgent.toLowerCase();
  const device =
    /ipad|tablet/.test(agent) ||
    (/android/.test(agent) && !/mobile/.test(agent))
      ? "Tablet"
      : /mobile|iphone|ipod|android/.test(agent)
        ? "Mobile"
        : "Desktop";
  const browser = /edg(e|ios|a)?\//.test(agent)
    ? "Edge"
    : /opr\//.test(agent)
      ? "Opera"
      : /firefox\//.test(agent)
        ? "Firefox"
        : /chrome\//.test(agent)
          ? "Chrome"
          : /safari\//.test(agent)
            ? "Safari"
            : "Unknown browser";
  const platform = /windows/.test(agent)
    ? "Windows"
    : /iphone|ipad|ipod/.test(agent)
      ? "iOS"
      : /android/.test(agent)
        ? "Android"
        : /macintosh|mac os/.test(agent)
          ? "macOS"
          : /linux/.test(agent)
            ? "Linux"
            : "Unknown platform";
  return { device, browser, platform };
}

function formatSessionDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function useResource(key, path, enabled = true) {
  return useQuery({
    queryKey: key,
    queryFn: () => api(path),
    enabled,
  });
}

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="boot-screen">
        <span className="spinner" />
        Preparing your workspace
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={user ? "/dashboard" : "/login"} replace />}
      />
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage mode="login" />
          )
        }
      />
      <Route
        path="/signup"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage mode="signup" />
          )
        }
      />
      <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
      <Route path="/reset-password" element={<AuthPage mode="reset" />} />
      <Route
        path="*"
        element={user ? <AppLayout /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}

function AuthPage({ mode }) {
  const { login, signup } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));
  const title =
    mode === "signup"
      ? "Create your account"
      : mode === "forgot"
        ? "Reset your password"
        : mode === "reset"
          ? "Choose a new password"
          : "Welcome back";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (mode === "signup") {
        if (values.password !== values.confirm)
          throw new Error("Passwords do not match");
        await signup({
          name: values.name,
          email: values.email,
          password: values.password,
        });
        navigate("/dashboard", { replace: true });
      } else if (mode === "login") {
        await login({ email: values.email, password: values.password });
        navigate("/dashboard", { replace: true });
      } else if (mode === "forgot") {
        const result = await api("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: values.email }),
        });
        setMessage(result.message);
      } else {
        if (values.password !== values.confirm)
          throw new Error("Passwords do not match");
        const result = await api("/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({
            token: new URLSearchParams(location.search).get("token"),
            password: values.password,
          }),
        });
        setMessage(result.message);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <span className="brand-mark">a</span> applytrack
      </div>
      <section className="auth-card">
        <div className="auth-icon">
          <BriefcaseBusiness size={19} />
        </div>
        <p className="eyebrow">YOUR CAREER, IN FOCUS</p>
        <h1>{title}</h1>
        <p className="auth-subtitle">
          {mode === "signup"
            ? "Build momentum. Keep every opportunity in reach."
            : "A calmer way to stay on top of every opportunity."}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <label>
              <span>
                Full name{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                autoComplete="name"
                value={values.name}
                onChange={set("name")}
                required
                minLength={2}
                maxLength={80}
                placeholder="Your name"
              />
            </label>
          )}
          {mode !== "reset" && (
            <label>
              <span>
                Email address{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={set("email")}
                required
                placeholder="you@example.com"
              />
            </label>
          )}
          {(mode === "login" || mode === "signup" || mode === "reset") && (
            <label>
              <span>
                Password{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <span className="password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={values.password}
                  onChange={set("password")}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
              {mode === "signup" && values.password && (
                <span className="strength-meter">
                  <i
                    className={
                      values.password.length >= 12
                        ? "strong"
                        : values.password.length >= 8
                          ? "medium"
                          : ""
                    }
                  />
                  Password strength
                </span>
              )}
            </label>
          )}
          {(mode === "signup" || mode === "reset") && (
            <label>
              <span>
                Confirm password{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={values.confirm}
                onChange={set("confirm")}
                required
                minLength={8}
                placeholder="Enter your password again"
              />
            </label>
          )}
          {error && <p className="form-message error">{error}</p>}
          {message && <p className="form-message success">{message}</p>}
          <button className="button primary wide" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                  ? "Send reset link"
                  : mode === "reset"
                    ? "Update password"
                    : "Sign in"}
            <ArrowRight size={16} />
          </button>
        </form>
        <div className="auth-links">
          {mode === "login" && (
            <>
              <Link to="/forgot-password">Forgot password?</Link>
              <span>
                New here? <Link to="/signup">Create an account</Link>
              </span>
            </>
          )}
          {mode === "signup" && (
            <span>
              Already have an account? <Link to="/login">Sign in</Link>
            </span>
          )}
          {(mode === "forgot" || mode === "reset") && (
            <Link to="/login">Back to sign in</Link>
          )}
        </div>
      </section>
      <p className="auth-footnote">
        <span>
          <Check size={13} /> Private by design
        </span>
        <span>Made for your next move</span>
      </p>
    </main>
  );
}

function AppLayout() {
  const { user, logout, setUser } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [connected, setConnected] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationAreaRef = useRef(null);
  const [theme, setTheme] = useState(user?.preferences?.theme || "light");
  const {
    data: notificationData,
    isLoading: notificationsLoading,
    error: notificationsError,
  } = useResource(["activity"], "/activity", notificationsOpen);
  const notifications = notificationData?.activities?.slice(0, 5) || [];
  const pageTitle =
    titleByPath[location.pathname] ||
    (location.pathname.startsWith("/applications/")
      ? "Application details"
      : "Workspace");

  useEffect(() => {
    if (!notificationsOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!notificationAreaRef.current?.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const socket = io(API_URL, { withCredentials: true, reconnection: true });
    const applicationEvents = [
      "application:created",
      "application:updated",
      "application:deleted",
      "application:status_changed",
    ];
    const refresh = (payload) => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
      queryClient.invalidateQueries({ queryKey: ["activity"] });
      if (payload?.activity)
        setToast(
          `${payload.activity.action.replace("_", " ")} · ${payload.activity.companyName}`,
        );
    };
    const synchronize = () => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
      queryClient.invalidateQueries({ queryKey: ["activity"] });
    };
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    applicationEvents.forEach((event) => socket.on(event, refresh));
    socket.on("dashboard:updated", synchronize);
    socket.on("calendar:updated", synchronize);
    socket.on("notification:created", synchronize);
    return () => {
      applicationEvents.forEach((event) => socket.off(event, refresh));
      socket.off("dashboard:updated", synchronize);
      socket.off("calendar:updated", synchronize);
      socket.off("notification:created", synchronize);
      socket.disconnect();
    };
  }, [queryClient]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function signOut() {
    await logout();
    queryClient.clear();
    navigate("/login");
  }

  async function changeTheme(nextTheme) {
    setTheme(nextTheme);
    try {
      const { user: updated } = await api("/profile", {
        method: "PATCH",
        body: JSON.stringify({ theme: nextTheme }),
      });
      setUser(updated);
    } catch (error) {
      setToast(error.message);
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <Link className="brand" to="/dashboard">
          <img className="brand-logo" src="/logo.png" alt="" />
          <span>applytrack</span>
        </Link>
        <div className="workspace-label">
          WORKSPACE <ChevronDown size={13} />
        </div>
        <div className="workspace-chip">
          <div className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</div>
          <span className="workspace-name">
            {user?.name || "My workspace"}
            <small>Personal space</small>
          </span>
          <ChevronDown size={14} />
        </div>
        <nav className="side-nav">
          <span className="nav-caption">WORKSPACE</span>
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {to === "/applications" && (
                <span className="nav-shortcut">⌘ 1</span>
              )}
            </NavLink>
          ))}
          <span className="nav-caption settings-caption">PREFERENCES</span>
          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            <Settings size={17} />
            <span>Settings</span>
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className={`connection ${connected ? "online" : ""}`}>
            <span className="connection-dot" />
            {connected ? "Live updates on" : "Connecting…"}
          </div>
          <div className="profile-button">
            <button
              className="profile-link"
              onClick={() => navigate("/profile")}
            >
              <div className="avatar">
                {user?.name?.slice(0, 1).toUpperCase()}
              </div>
              <span className="workspace-name">
                {user?.name}
                <small>{user?.email}</small>
              </span>
            </button>
            <button
              aria-label="Sign out"
              className="icon-button logout-button"
              onClick={signOut}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
      {sidebarOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{pageTitle}</strong>
          </div>
          <div className="topbar-actions">
            <button
              className="icon-button"
              title={
                theme === "light"
                  ? "Switch to dark mode"
                  : "Switch to light mode"
              }
              onClick={() => changeTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <div className="topbar-divider" />
            <div className="notification-area" ref={notificationAreaRef}>
              <button
                className="icon-button notification-button"
                type="button"
                title="Notifications"
                aria-label="Notifications"
                aria-haspopup="dialog"
                aria-expanded={notificationsOpen}
                aria-controls="notification-panel"
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <Bell size={17} />
              </button>
              {notificationsOpen && (
                <section
                  className="notification-panel"
                  id="notification-panel"
                  role="dialog"
                  aria-label="Recent notifications"
                >
                  <div className="notification-heading">
                    <strong>Notifications</strong>
                    <span>Recent activity</span>
                  </div>
                  {notificationsLoading ? (
                    <p className="notification-message">Loading activity…</p>
                  ) : notificationsError ? (
                    <p className="notification-message error">
                      Couldn’t load notifications: {notificationsError.message}
                    </p>
                  ) : notifications.length ? (
                    <div className="notification-list">
                      {notifications.map((item) => (
                        <button
                          className="notification-item"
                          key={item._id}
                          type="button"
                          onClick={() => {
                            setNotificationsOpen(false);
                            navigate("/activity");
                          }}
                        >
                          <span className="notification-item-icon">
                            <ActivityIcon size={14} />
                          </span>
                          <span className="notification-item-copy">
                            <span>
                              {activityActionText[item.action] || "Updated"}{" "}
                              <strong>{item.companyName}</strong>
                            </span>
                            <time>
                              {formatIST(item.occurredAt, { time: true })}
                            </time>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="notification-message">No activity yet.</p>
                  )}
                  <Link
                    className="notification-footer"
                    to="/activity"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    View all activity <ArrowRight size={14} />
                  </Link>
                </section>
              )}
            </div>
            <button
              className="button primary small-button"
              onClick={() => navigate("/applications/new")}
            >
              <Plus size={16} /> Add application
            </button>
          </div>
        </header>
        <div className="page-content">
          <Routes>
            <Route
              path="/dashboard"
              element={<Dashboard navigate={navigate} />}
            />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route
              path="/applications/new"
              element={<ApplicationsPage forceCreate />}
            />
            <Route
              path="/applications/:id"
              element={<ApplicationDetailsPage />}
            />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route
              path="/settings"
              element={
                <SettingsPage
                  user={user}
                  onUpdate={setUser}
                  theme={theme}
                  setTheme={changeTheme}
                  onLogout={signOut}
                />
              }
            />
            <Route
              path="/profile"
              element={<ProfilePage user={user} onUpdate={setUser} />}
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
      {toast && (
        <div className="toast">
          <span className="toast-check">
            <Check size={14} />
          </span>
          {toast}
          <button className="toast-close" onClick={() => setToast("")}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children && <div className="heading-actions">{children}</div>}
    </div>
  );
}

function getAverageDailyRating(filledCount, dailyTarget) {
  return Math.min(filledCount / dailyTarget, 10).toFixed(1);
}

const motivationalQuotes = [
  "Every form you complete is one more door you have opened.",
  "Consistency turns a long search into steady progress.",
  "Your effort is adding up. Keep moving at your own pace.",
  "One more application is one more chance to be seen.",
  "You showed up and followed through. Give yourself credit.",
  "You are building momentum one thoughtful application at a time.",
  "Small steps today can lead to a big opportunity tomorrow.",
  "Your persistence is a strength. Keep going.",
  "Progress is made one application at a time.",
  "Keep going. Your next opportunity could be closer than it feels.",
];
let previousMotivationalQuoteIndex = -1;

function getMotivationalQuote(previousQuote) {
  const availableIndexes = motivationalQuotes
    .map((_, index) => index)
    .filter(
      (index) =>
        index !== previousMotivationalQuoteIndex &&
        motivationalQuotes[index] !== previousQuote,
    );
  const selectedIndex =
    availableIndexes[Math.floor(Math.random() * availableIndexes.length)];
  previousMotivationalQuoteIndex = selectedIndex;
  return motivationalQuotes[selectedIndex];
}

function Dashboard({ navigate }) {
  const { data, isLoading, error } = useResource(["dashboard"], "/dashboard");
  const { data: appData } = useResource(
    ["applications", "recent"],
    "/applications?limit=6",
  );
  const dailyTarget = data?.stats?.target ?? 5;
  const filledToday = data?.stats?.filledToday ?? 0;
  const [motivationQuote, setMotivationQuote] = useState("");
  const previousQuote = useRef("");
  useEffect(() => {
    if (filledToday >= dailyTarget) {
      const nextQuote = getMotivationalQuote(previousQuote.current);
      previousQuote.current = nextQuote;
      setMotivationQuote(nextQuote);
    } else {
      setMotivationQuote("");
    }
  }, [filledToday, dailyTarget]);
  if (error) return <ErrorState message={error.message} />;
  const stats = data?.stats;
  const cards = [
    {
      label: "Applications",
      value: stats?.total ?? "—",
      meta: "Total tracked",
      icon: BriefcaseBusiness,
    },
    {
      label: "Forms filled",
      value: stats?.filled ?? "—",
      meta: `${stats?.completion ?? 0}% completion`,
      icon: Check,
    },
    {
      label: "Pending",
      value: stats?.pending ?? "—",
      meta: "Ready for your next step",
      icon: Clock3,
    },
    {
      label: "Links unavailable",
      value: stats?.notWorking ?? "—",
      meta: "Flagged for review",
      icon: Link2,
    },
    {
      label: "Filled + unavailable",
      value: stats?.resolved ?? "—",
      meta: "Filled forms and flagged links",
      icon: Check,
    },
  ];
  const weekly = data?.weekly || [];
  const targetProgress = Math.min(100, (filledToday / dailyTarget) * 100);
  const weeklyFilled = weekly.reduce((total, day) => total + day.filled, 0);
  const weeklyGoalDays = weekly.filter(
    (day) => day.filled >= dailyTarget,
  ).length;
  const weeklyAverageScore = getAverageDailyRating(weeklyFilled, dailyTarget);
  return (
    <>
      <PageHeading
        eyebrow={new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          weekday: "long",
          day: "numeric",
          month: "long",
        })
          .format(new Date())
          .toUpperCase()}
        title="Good to see you."
        description="A clear view of your search, one step at a time."
      >
        <button
          className="button secondary"
          onClick={() => navigate("/applications")}
        >
          <ArrowDownToLine size={15} /> View all
        </button>
        <button
          className="button primary"
          onClick={() => navigate("/applications/new")}
        >
          <Plus size={16} /> Add opportunity
        </button>
      </PageHeading>
      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="stats-grid dashboard-stats">
            {cards.map(({ label, value, meta, icon: Icon }) => (
              <article className="stat-card" key={label}>
                <div className="stat-top">
                  <span>{label}</span>
                  <span className="stat-icon">
                    <Icon size={16} />
                  </span>
                </div>
                <strong>{value}</strong>
                <small>{meta}</small>
              </article>
            ))}
          </div>
          {motivationQuote && (
            <section className="target-celebration" aria-live="polite">
              <span className="celebration-icon">
                <Sparkles size={17} />
              </span>
              <div>
                <strong>
                  {filledToday > dailyTarget
                    ? "You went beyond today's target!"
                    : "You reached today's target!"}
                </strong>
                <p>“{motivationQuote}”</p>
              </div>
            </section>
          )}
          <div className="dashboard-grid">
            <section className="card chart-card">
              <div className="card-heading">
                <div>
                  <h2>Application activity</h2>
                  <p>Added and forms filled over the last 7 days</p>
                </div>
                <span className="period-chip">
                  This week <ChevronDown size={13} />
                </span>
              </div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data?.weekly || []}
                    margin={{ top: 10, right: 6, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="addedFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#5268df"
                          stopOpacity={0.19}
                        />
                        <stop
                          offset="100%"
                          stopColor="#5268df"
                          stopOpacity={0.01}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 4"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value) =>
                        new Date(`${value}T12:00:00+05:30`).toLocaleDateString(
                          "en-IN",
                          { timeZone: "Asia/Kolkata", weekday: "short" },
                        )
                      }
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                        color: "var(--text)",
                      }}
                      labelFormatter={(value) =>
                        formatIST(`${value}T12:00:00+05:30`)
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="added"
                      name="Added"
                      stroke="#586ee5"
                      strokeWidth={2.2}
                      fill="url(#addedFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="filled"
                      name="Filled"
                      stroke="#54a987"
                      strokeWidth={2}
                      fill="transparent"
                    />
                    <ReferenceLine
                      y={dailyTarget}
                      ifOverflow="extendDomain"
                      stroke="#d6a64c"
                      strokeDasharray="4 4"
                      label={{
                        value: "Daily target",
                        fill: "#a47d36",
                        position: "insideTopLeft",
                        fontSize: 9,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-legend">
                <span>
                  <i className="legend-dot indigo" /> Added
                </span>
                <span>
                  <i className="legend-dot green" /> Filled
                </span>
                <span>
                  <i className="legend-dot amber" /> Daily target
                </span>
              </div>
            </section>
            <section className="card snapshot-card">
              <div className="card-heading">
                <div>
                  <h2>Search snapshot</h2>
                  <p>Your opportunities at a glance</p>
                </div>
              </div>
              <div className="snapshot-numbers">
                <div>
                  <strong>{stats?.internships ?? 0}</strong>
                  <span>Internships</span>
                </div>
                <div className="snapshot-divider" />
                <div>
                  <strong>{stats?.jobs ?? 0}</strong>
                  <span>Full-time roles</span>
                </div>
                <div className="snapshot-divider" />
                <div>
                  <strong>{stats?.ppoCount ?? 0}</strong>
                  <span>PPO offers</span>
                  <small className="snapshot-number-detail">
                    {stats?.averagePpoLpa != null
                      ? `Avg ${stats.averagePpoLpa.toFixed(1)} LPA`
                      : "No package data"}
                  </small>
                </div>
              </div>
              <div className="progress-heading">
                <span>Completion rate</span>
                <strong>{stats?.completion ?? 0}%</strong>
              </div>
              <div className="progress-track">
                <span style={{ width: `${stats?.completion ?? 0}%` }} />
              </div>
              <div className="target-box">
                <div className="target-icon">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <strong>
                    {filledToday} / {dailyTarget} filled today
                  </strong>
                  <small>
                    {filledToday >= dailyTarget
                      ? "Daily target reached"
                      : `${dailyTarget - filledToday} more to reach your daily target`}
                  </small>
                  <div
                    className="target-progress-track"
                    role="img"
                    aria-label={`Daily target progress: ${filledToday} of ${dailyTarget} forms filled`}
                  >
                    <span style={{ width: `${targetProgress}%` }} />
                  </div>
                </div>
                <span className="target-check">
                  {filledToday >= dailyTarget ? (
                    <Check size={16} />
                  ) : (
                    <ArrowRight size={15} />
                  )}
                </span>
              </div>
            </section>
          </div>
          <section className="card weekly-momentum">
            <div className="card-heading">
              <div>
                <h2>This week&apos;s momentum</h2>
                <p>Your progress is based on applications marked filled.</p>
              </div>
              <button
                className="text-button"
                onClick={() => navigate("/analytics")}
              >
                Full analytics <ArrowRight size={14} />
              </button>
            </div>
            <div className="weekly-momentum-grid">
              <div>
                <strong>{weeklyFilled}</strong>
                <span>Forms filled</span>
              </div>
              <div>
                <strong>
                  {weeklyAverageScore}
                  <small>/10</small>
                </strong>
                <span>Average daily rating</span>
              </div>
              <div>
                <strong>
                  {weeklyGoalDays}
                  <small>/7</small>
                </strong>
                <span>Daily goals reached</span>
              </div>
            </div>
            <div className="weekly-goal-track">
              <span style={{ width: `${(weeklyGoalDays / 7) * 100}%` }} />
            </div>
          </section>
          <div className="dashboard-lower-grid">
            <section className="card recent-card">
              <div className="card-heading">
                <div>
                  <h2>Recently added</h2>
                  <p>The latest opportunities in your tracker</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => navigate("/applications")}
                >
                  View all <ArrowRight size={14} />
                </button>
              </div>
              <ApplicationTable
                applications={appData?.applications || []}
                compact
              />
              {!appData?.applications?.length && (
                <EmptyState
                  title="A fresh start"
                  description="Add an opportunity to start tracking your search."
                  action={
                    <button
                      className="button secondary"
                      onClick={() => navigate("/applications/new")}
                    >
                      <Plus size={15} /> Add your first application
                    </button>
                  }
                />
              )}
            </section>
            <section className="card dashboard-activity-card">
              <div className="card-heading">
                <div>
                  <h2>Recent activity</h2>
                  <p>Your latest application updates</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => navigate("/activity")}
                >
                  View all <ArrowRight size={14} />
                </button>
              </div>
              {data?.recentActivity?.length ? (
                <div className="activity-list">
                  {data.recentActivity.slice(0, 5).map((item) => (
                    <article className="activity-item" key={item._id}>
                      <span className={`activity-marker ${item.action}`}>
                        <ActivityIcon size={12} />
                      </span>
                      <div className="activity-copy">
                        <p>
                          {activityActionText[item.action] || "Updated"}{" "}
                          <strong>{item.companyName}</strong>
                        </p>
                        <span>{item.role}</span>
                      </div>
                      <time>{formatIST(item.occurredAt, { time: true })}</time>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="dashboard-activity-empty">
                  Application changes will appear here as you update your
                  tracker.
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="stats-grid dashboard-stats">
        {[1, 2, 3, 4, 5].map((item) => (
          <div className="stat-card skeleton" key={item} />
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="card skeleton chart-card" />
        <div className="card skeleton snapshot-card" />
      </div>
    </>
  );
}

function ApplicationsPage({ forceCreate = false }) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("pending");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(forceCreate ? "create" : "");
  const [editing, setEditing] = useState(null);
  const [pendingFill, setPendingFill] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const query = new URLSearchParams({ page, limit: 10, sort });
  if (search.trim()) query.set("search", search.trim());
  if (status) query.set("status", status);
  if (type) query.set("type", type);
  const queryKey = ["applications", page, search, status, type, sort];
  const { data, isLoading, error } = useResource(
    queryKey,
    `/applications?${query}`,
  );
  const applications = data?.applications || [];

  useEffect(() => {
    if (location.pathname === "/applications/new") setModal("create");
  }, [location.pathname]);

  async function changeStatus(application, nextStatus) {
    try {
      await api(`/applications/${application._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setNotice(
        nextStatus === "filled"
          ? "Marked as form filled"
          : nextStatus === "not_working"
            ? "Link marked unavailable"
            : "Application restored to pending",
      );
    } catch (requestError) {
      setNotice(requestError.message);
    }
  }

  function deleteApplication(application) {
    setPendingDelete(application);
  }

  async function confirmDelete() {
    const application = pendingDelete;
    if (!application) return;
    try {
      await api(`/applications/${application._id}`, { method: "DELETE" });
      setPendingDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["applications"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setNotice("Application deleted");
    } catch (requestError) {
      setPendingDelete(null);
      setNotice(requestError.message);
    }
  }

  function copyLink(url) {
    navigator.clipboard
      .writeText(url)
      .then(() => setNotice("Application link copied"))
      .catch(() => setNotice("Could not copy this link"));
  }

  async function exportApplications() {
    setExporting(true);
    try {
      const response = await fetch(`${API_URL}/api/export`, {
        credentials: "include",
      });
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok) {
        const errorData = contentType.includes("application/json")
          ? await response.json()
          : null;
        throw new Error(errorData?.message || "Could not export applications");
      }
      if (!contentType.includes("text/csv")) {
        throw new Error("The server returned an invalid CSV export");
      }
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = "applytrack-applications.csv";
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      setNotice("Applications exported");
    } catch (requestError) {
      setNotice(requestError.message || "Could not export applications");
    } finally {
      setExporting(false);
    }
  }

  async function confirmFilled() {
    const application = pendingFill;
    setPendingFill(null);
    if (application) await changeStatus(application, "filled");
  }

  return (
    <>
      <PageHeading
        eyebrow="YOUR OPPORTUNITIES"
        title="Applications"
        description="Keep every role, deadline, and next step in one place."
      >
        <button
          className="button secondary"
          type="button"
          onClick={exportApplications}
          disabled={exporting}
        >
          <ArrowDownToLine size={15} />{" "}
          {exporting ? "Preparing CSV…" : "Export CSV"}
        </button>
        <button
          className="button primary"
          onClick={() => {
            setEditing(null);
            setModal("create");
          }}
        >
          <Plus size={16} /> Add application
        </button>
      </PageHeading>
      {notice && (
        <button className="inline-notice" onClick={() => setNotice("")}>
          {notice}
          <X size={14} />
        </button>
      )}
      <section className="card applications-card">
        <div className="filter-toolbar">
          <label className="search-field">
            <Search size={16} />
            <input
              placeholder="Search company, role, or link"
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
            <kbd>⌘ K</kbd>
          </label>
          <select
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="filled">Filled</option>
            <option value="not_working">Not working</option>
          </select>
          <select
            value={type}
            onChange={(event) => {
              setPage(1);
              setType(event.target.value);
            }}
            aria-label="Filter by opportunity type"
          >
            <option value="">All types</option>
            <option value="internship">Internship</option>
            <option value="full_time">Full-time job</option>
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sort applications"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="company">Company A–Z</option>
            <option value="highest_package">Highest package</option>
            <option value="updated">Recently updated</option>
          </select>
        </div>
        <div className="result-count">
          {data?.total ?? 0}{" "}
          {data?.total === 1 ? "opportunity" : "opportunities"}
          {search && ` matching “${search}”`}
        </div>
        {error ? (
          <ErrorState message={error.message} />
        ) : isLoading ? (
          <TableSkeleton />
        ) : applications.length ? (
          <>
            <ApplicationTable
              applications={applications}
              onEdit={(item) => {
                setEditing(item);
                setModal("edit");
              }}
              onDelete={deleteApplication}
              onStatus={(application, nextStatus) =>
                nextStatus === "filled"
                  ? setPendingFill(application)
                  : changeStatus(application, nextStatus)
              }
              onCopy={copyLink}
            />
            {data.pages > 1 && (
              <div className="pagination">
                <span>
                  Page {page} of {data.pages}
                </span>
                <div>
                  <button
                    className="icon-button"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    className="icon-button"
                    disabled={page >= data.pages}
                    onClick={() => setPage((value) => value + 1)}
                    aria-label="Next page"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title={
              search || status || type
                ? "No matching applications"
                : "Your tracker is ready"
            }
            description={
              search || status || type
                ? "Try changing the search or filters."
                : "Add your first opportunity and keep your next move organized."
            }
            action={
              <button
                className="button secondary"
                onClick={() => {
                  setSearch("");
                  setStatus("");
                  setType("");
                  setModal("create");
                }}
              >
                <Plus size={15} /> Add application
              </button>
            }
          />
        )}
      </section>
      {modal && (
        <ApplicationModal
          application={editing}
          onClose={() => setModal("")}
          onSaved={() => {
            setModal("");
            setEditing(null);
            queryClient.invalidateQueries({ queryKey: ["applications"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          }}
        />
      )}
      {pendingFill && (
        <SubmissionConfirmDialog
          application={pendingFill}
          onCancel={() => setPendingFill(null)}
          onConfirm={confirmFilled}
        />
      )}
      {pendingDelete && (
        <DeleteConfirmDialog
          application={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}

function ApplicationTable({
  applications,
  compact = false,
  onEdit,
  onDelete,
  onStatus,
  onCopy,
}) {
  return (
    <div className="table-scroll">
      <table className="application-table">
        <thead>
          <tr>
            <th>COMPANY / ROLE</th>
            <th>TYPE</th>
            <th>PACKAGE</th>
            <th>ADDED (IST)</th>
            <th>STATUS</th>
            {!compact && <th className="actions-head">ACTIONS</th>}
          </tr>
        </thead>
        <tbody>
          {applications.map((application) => (
            <tr key={application._id}>
              <td>
                <div className="company-cell">
                  <div
                    className={`company-avatar avatar-${(application.companyName?.charCodeAt(0) || 0) % 5}`}
                  >
                    {application.companyName?.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <Link
                      className="company-link"
                      to={`/applications/${application._id}`}
                    >
                      <strong>{application.companyName}</strong>
                    </Link>
                    <small>{application.role}</small>
                  </div>
                </div>
              </td>
              <td>
                <span className={`type-chip ${application.type}`}>
                  {application.type === "internship"
                    ? "Internship"
                    : "Full-time"}
                </span>
              </td>
              <td className="package-cell">
                {application.type === "internship" ? (
                  <>
                    <div>{money(application.stipendInr)}/mo</div>
                    {application.ppoLpa != null && (
                      <small>PPO: {application.ppoLpa} LPA</small>
                    )}
                  </>
                ) : (
                  `${application.packageLpa ?? "—"}${application.packageLpa ? " LPA" : ""}`
                )}
              </td>
              <td className="date-cell">
                {formatIST(application.createdAt, { time: true })}
              </td>
              <td>
                <StatusBadge status={application.status} />
              </td>
              {!compact && (
                <td>
                  <div className="row-actions">
                    <a
                      className="table-action"
                      href={application.url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open application link"
                    >
                      <ArrowRight size={15} />
                    </a>
                    <button
                      className="table-action"
                      onClick={() => onCopy?.(application.url)}
                      title="Copy application link"
                    >
                      <Link2 size={15} />
                    </button>
                    {application.status === "pending" && (
                      <button
                        className="table-action fill-action"
                        onClick={() => onStatus?.(application, "filled")}
                        title="Confirm form submitted"
                      >
                        <Check size={15} />
                      </button>
                    )}
                    {application.status !== "not_working" && (
                      <button
                        className="table-action broken-action"
                        onClick={() => onStatus?.(application, "not_working")}
                        title="Mark link as not working"
                      >
                        <CircleHelp size={15} />
                      </button>
                    )}
                    {application.status !== "pending" && (
                      <button
                        className="table-action"
                        onClick={() => onStatus?.(application, "pending")}
                        title="Restore to pending"
                      >
                        <Clock3 size={15} />
                      </button>
                    )}
                    <button
                      className="table-action"
                      onClick={() => onEdit?.(application)}
                      title="Edit"
                    >
                      <Settings size={15} />
                    </button>
                    <button
                      className="table-action delete-action"
                      onClick={() => onDelete?.(application)}
                      title="Delete"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ status }) {
  const labels = {
    pending: "Pending",
    filled: "Filled",
    not_working: "Not working",
  };
  return (
    <span className={`status-badge ${status}`}>
      <i />
      {labels[status] || status}
    </span>
  );
}

function ApplicationModal({ application, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    companyName: application?.companyName || "",
    role: application?.role || "",
    url: application?.url || "",
    type: application?.type || "internship",
    packageLpa: application?.packageLpa ?? "",
    ppoLpa: application?.ppoLpa ?? "",
    stipendInr: application?.stipendInr ?? "",
    deadline: application?.deadline ? istDateKey(application.deadline) : "",
    location: application?.location || "",
    workMode: application?.workMode || "",
    source: application?.source || "",
    notes: application?.notes || "",
  });
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      ...form,
      ...(form.deadline
        ? {
            deadline: new Date(`${form.deadline}T23:59:59+05:30`).toISOString(),
          }
        : { deadline: "" }),
    };
    try {
      await api(
        application ? `/applications/${application._id}` : "/applications",
        {
          method: application ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      onSaved();
    } catch (requestError) {
      if (
        requestError.status === 409 &&
        window.confirm(`${requestError.message}. Add it anyway?`)
      ) {
        try {
          await api("/applications", {
            method: "POST",
            body: JSON.stringify({ ...payload, allowDuplicate: true }),
          });
          onSaved();
        } catch (retryError) {
          setError(retryError.message);
        }
      } else {
        setError(requestError.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-modal-title"
      >
        <header className="modal-header">
          <div>
            <p className="eyebrow">
              {application ? "KEEP IT CURRENT" : "A NEW OPPORTUNITY"}
            </p>
            <h2 id="application-modal-title">
              {application ? "Edit application" : "Add application"}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <form className="application-form" onSubmit={submit}>
          <div className="form-grid">
            <label>
              <span>
                Company name{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                value={form.companyName}
                onChange={update("companyName")}
                required
                maxLength={120}
                placeholder="e.g. Linear"
              />
            </label>
            <label>
              <span>
                Job role{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                value={form.role}
                onChange={update("role")}
                required
                maxLength={120}
                placeholder="e.g. Product Design Intern"
              />
            </label>
            <label className="span-two">
              <span>
                Application link{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                type="url"
                value={form.url}
                onChange={update("url")}
                required
                placeholder="https://company.com/careers/…"
              />
            </label>
            <label>
              <span>
                Opportunity type{" "}
                <span className="required-asterisk" aria-hidden="true">
                  *
                </span>
              </span>
              <select value={form.type} onChange={update("type")}>
                <option value="internship">Internship</option>
                <option value="full_time">Full-time job</option>
              </select>
            </label>
            {form.type === "internship" ? (
              <>
                <label>
                  <span>
                    Monthly stipend (INR){" "}
                    <span className="required-asterisk" aria-hidden="true">
                      *
                    </span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={form.stipendInr}
                    onChange={update("stipendInr")}
                    required
                    placeholder="e.g. 35000"
                  />
                </label>
                <label>
                  <span>
                    PPO package (LPA){" "}
                    <span className="optional-label">(optional)</span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="1000"
                    step="0.1"
                    value={form.ppoLpa}
                    onChange={update("ppoLpa")}
                    placeholder="If offered, e.g. 12"
                  />
                </label>
              </>
            ) : (
              <label>
                Package (LPA)
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.packageLpa}
                  onChange={update("packageLpa")}
                  placeholder="e.g. 12"
                />
              </label>
            )}
            <label>
              Application deadline
              <input
                type="date"
                value={form.deadline}
                onChange={update("deadline")}
              />
            </label>
            <label>
              Location
              <input
                value={form.location}
                onChange={update("location")}
                maxLength={120}
                placeholder="e.g. Bengaluru"
              />
            </label>
            <label>
              Work mode
              <select value={form.workMode} onChange={update("workMode")}>
                <option value="">Select</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="on_site">On-site</option>
              </select>
            </label>
            <label>
              Source
              <select value={form.source} onChange={update("source")}>
                <option value="">Select</option>
                <option value="linkedin">LinkedIn</option>
                <option value="company_website">Company website</option>
                <option value="referral">Referral</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="span-two">
              Notes
              <textarea
                rows="3"
                maxLength={2000}
                value={form.notes}
                onChange={update("notes")}
                placeholder="A detail worth remembering…"
              />
            </label>
          </div>
          {error && <p className="form-message error">{error}</p>}
          <footer className="modal-footer">
            <span>Dates are tracked in Indian Standard Time</span>
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button className="button primary" disabled={busy}>
              {busy
                ? "Saving…"
                : application
                  ? "Save changes"
                  : "Add opportunity"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useResource(
    ["application", id],
    `/applications/${id}`,
  );
  const application = data?.application;
  const [message, setMessage] = useState("");
  const [confirmFill, setConfirmFill] = useState(false);

  async function updateStatus(status) {
    try {
      await api(`/applications/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["application", id] }),
        queryClient.invalidateQueries({ queryKey: ["applications"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ]);
      setMessage("Application updated");
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  if (isLoading) return <div className="card skeleton detail-skeleton" />;
  if (error) return <ErrorState message={error.message} />;
  if (!application) return <NotFound />;
  const history = [...(application.statusHistory || [])].reverse();
  return (
    <>
      <button className="back-link" onClick={() => navigate("/applications")}>
        <ChevronLeft size={15} /> All applications
      </button>
      <PageHeading
        eyebrow={`${application.type === "internship" ? "INTERNSHIP" : "FULL-TIME ROLE"} · ADDED ${formatIST(application.createdAt).toUpperCase()}`}
        title={application.companyName}
        description={application.role}
      >
        <a
          className="button secondary"
          href={application.url}
          target="_blank"
          rel="noreferrer"
        >
          <ArrowRight size={15} /> Open application
        </a>
        <button
          className="button primary"
          onClick={() =>
            application.status === "filled"
              ? updateStatus("pending")
              : setConfirmFill(true)
          }
        >
          {application.status === "filled" ? "Undo filled" : "Mark form filled"}
        </button>
      </PageHeading>
      {message && (
        <button className="inline-notice" onClick={() => setMessage("")}>
          {message}
          <X size={14} />
        </button>
      )}
      <div className="detail-layout">
        <section className="card detail-card">
          <div className="detail-card-heading">
            <h2>Opportunity details</h2>
            <StatusBadge status={application.status} />
          </div>
          <div className="detail-grid">
            <DetailItem label="Company" value={application.companyName} />
            <DetailItem label="Role" value={application.role} />
            <DetailItem
              label="Opportunity type"
              value={
                application.type === "internship"
                  ? "Internship"
                  : "Full-time job"
              }
            />
            <DetailItem
              label={
                application.type === "internship"
                  ? "Monthly stipend"
                  : "Package"
              }
              value={
                application.type === "internship"
                  ? `${money(application.stipendInr)} / month`
                  : application.packageLpa
                    ? `${application.packageLpa} LPA`
                    : "—"
              }
            />
            {application.type === "internship" && (
              <DetailItem
                label="PPO package"
                value={
                  application.ppoLpa != null
                    ? `${application.ppoLpa} LPA`
                    : "Not specified"
                }
              />
            )}
            <DetailItem label="Location" value={application.location || "—"} />
            <DetailItem
              label="Work mode"
              value={application.workMode?.replace("_", " ") || "—"}
            />
            <DetailItem
              label="Source"
              value={application.source?.replace("_", " ") || "—"}
            />
            <DetailItem
              label="Deadline"
              value={formatIST(application.deadline)}
            />
            <DetailItem
              label="Added"
              value={formatIST(application.createdAt, { time: true })}
            />
            <DetailItem
              label="Last updated"
              value={formatIST(application.updatedAt, { time: true })}
            />
            <div className="detail-item span-two">
              <span>Application link</span>
              <a href={application.url} target="_blank" rel="noreferrer">
                {application.url} <ArrowRight size={13} />
              </a>
            </div>
            {application.notes && (
              <div className="detail-item span-two">
                <span>Notes</span>
                <p>{application.notes}</p>
              </div>
            )}
          </div>
          <div className="detail-actions">
            <button
              className="button secondary"
              onClick={() => updateStatus("not_working")}
            >
              Mark link not working
            </button>
            {application.status !== "pending" && (
              <button
                className="button secondary"
                onClick={() => updateStatus("pending")}
              >
                Restore to pending
              </button>
            )}
          </div>
        </section>
        <section className="card detail-history">
          <h2>Status history</h2>
          {history.length ? (
            history.map((entry, index) => (
              <div className="history-item" key={`${entry.changedAt}-${index}`}>
                <StatusBadge status={entry.status} />
                <time>{formatIST(entry.changedAt, { time: true })}</time>
              </div>
            ))
          ) : (
            <p className="muted-copy">No status changes recorded.</p>
          )}
        </section>
      </div>
      {confirmFill && (
        <SubmissionConfirmDialog
          application={application}
          onCancel={() => setConfirmFill(false)}
          onConfirm={() => {
            setConfirmFill(false);
            return updateStatus("filled");
          }}
        />
      )}
    </>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SubmissionConfirmDialog({ application, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    await onConfirm();
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) =>
        event.target === event.currentTarget && !busy && onCancel()
      }
    >
      <section
        className="submission-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="submission-dialog-title"
        aria-describedby="submission-dialog-description"
      >
        <div className="submission-icon">
          <Check size={19} />
        </div>
        <p className="eyebrow">APPLICATION CHECK-IN</p>
        <h2 id="submission-dialog-title">Did you submit the application?</h2>
        <p id="submission-dialog-description">
          This only updates your ApplyTrack status. It does not submit the
          company&apos;s form for you.
        </p>
        <div className="submission-opportunity">
          <strong>{application.companyName}</strong>
          <span>{application.role}</span>
        </div>
        <a
          className="submission-open-link"
          href={application.url}
          target="_blank"
          rel="noreferrer"
        >
          Open application form <ArrowRight size={14} />
        </a>
        <div className="submission-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onCancel}
            disabled={busy}
            autoFocus
          >
            Not yet
          </button>
          <button
            type="button"
            className="button primary"
            onClick={confirm}
            disabled={busy}
          >
            <Check size={15} />
            {busy ? "Updating…" : "Yes, I submitted it"}
          </button>
        </div>
      </section>
    </div>
  );
}

function DeleteConfirmDialog({ application, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) =>
        event.target === event.currentTarget && !busy && onCancel()
      }
    >
      <section
        className="delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <div className="delete-icon">
          <Trash2 size={19} />
        </div>
        <p className="eyebrow">DELETE APPLICATION</p>
        <h2 id="delete-dialog-title">Are you sure?</h2>
        <p id="delete-dialog-description">
          This will permanently delete this application. This action cannot be
          undone.
        </p>
        <div className="submission-opportunity">
          <strong>{application.companyName}</strong>
          <span>{application.role}</span>
        </div>
        <div className="submission-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onCancel}
            disabled={busy}
            autoFocus
          >
            No, keep it
          </button>
          <button
            type="button"
            className="button danger"
            onClick={confirm}
            disabled={busy}
          >
            <Trash2 size={15} />
            {busy ? "Deleting…" : "Yes, delete"}
          </button>
        </div>
      </section>
    </div>
  );
}

function CalendarPage() {
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState("");
  const { data, isLoading, error } = useResource(["calendar"], "/calendar");
  const monthParts = Object.fromEntries(
    new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "numeric",
    })
      .formatToParts(month)
      .map(({ type, value }) => [type, value]),
  );
  const year = Number(monthParts.year);
  const monthNumber = Number(monthParts.month);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1, 12));
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, index) => {
    const day = new Date(
      Date.UTC(year, monthNumber - 1, 1 - mondayOffset + index, 12),
    );
    const key = day.toISOString().slice(0, 10);
    return { day, key, current: day.getUTCMonth() === monthNumber - 1 };
  });
  const events = data?.events || [];
  const dailyTarget = data?.target ?? 5;
  const selectedEvents = events.filter(
    (event) => istDateKey(event.date) === selected,
  );
  const getApplicationCounts = (dayEvents) => ({
    added: dayEvents.filter((event) => event.kind === "created").length,
    filled: dayEvents.filter((event) => event.kind === "filled").length,
  });
  const selectedCounts = getApplicationCounts(selectedEvents);
  const selectedScore = selectedCounts.filled;
  const todayEvents = events.filter(
    (event) => istDateKey(event.date) === istDateKey(new Date()),
  );
  const todayCounts = getApplicationCounts(todayEvents);
  const todayScore = todayCounts.filled;
  const monthName = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(month);
  return (
    <>
      <PageHeading
        eyebrow="STAY AHEAD"
        title="Calendar"
        description="See your applications, milestones, and deadlines across time."
      >
        <div className="calendar-controls">
          <button
            className="button secondary"
            onClick={() => setMonth(new Date())}
          >
            Today
          </button>
          <button
            className="icon-button"
            onClick={() =>
              setMonth(new Date(Date.UTC(year, monthNumber - 2, 1, 12)))
            }
            aria-label="Previous month"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            className="icon-button"
            onClick={() =>
              setMonth(new Date(Date.UTC(year, monthNumber, 1, 12)))
            }
            aria-label="Next month"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </PageHeading>
      {error ? (
        <ErrorState message={error.message} />
      ) : (
        <div className="calendar-layout">
          <section className="card calendar-card">
            <div className="calendar-title">
              <h2>{monthName}</h2>
              <div className="calendar-legend">
                <span>
                  <i className="legend-dot indigo" /> Added
                </span>
                <span>
                  <i className="legend-dot green" /> Filled
                </span>
                <span>
                  <i className="legend-dot amber" /> Deadline
                </span>
              </div>
            </div>
            <div className="calendar-grid weekdays">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="calendar-grid">
              {days.map(({ day, key, current }) => {
                const today = key === istDateKey(new Date());
                const dayEvents = events.filter(
                  (event) => istDateKey(event.date) === key,
                );
                const applicationCounts = getApplicationCounts(dayEvents);
                const dailyScore = applicationCounts.filled;
                return (
                  <button
                    key={key}
                    className={`calendar-day ${!current ? "outside" : ""} ${today ? "today" : ""} ${selected === key ? "selected" : ""}`}
                    onClick={() => setSelected(key)}
                    aria-label={`${key}: ${applicationCounts.added} applications added, ${applicationCounts.filled} forms filled against a daily target of ${dailyTarget}`}
                  >
                    <span className="day-number">{day.getUTCDate()}</span>
                    <span className="day-application-counts">
                      <span className="created">
                        {applicationCounts.added} added
                      </span>
                      <span className="filled">
                        {applicationCounts.filled} filled
                      </span>
                      <span className="day-score">
                        {dailyScore}/{dailyTarget} score
                      </span>
                    </span>
                    <span className="day-dots">
                      {dayEvents.slice(0, 3).map((event) => (
                        <i key={event.id} className={event.kind} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            {isLoading && (
              <div className="calendar-loading">
                <span className="spinner" /> Loading calendar
              </div>
            )}
          </section>
          <aside className="card calendar-side">
            <p className="eyebrow">
              {selected ? "SELECTED DAY" : "YOUR CALENDAR"}
            </p>
            <h2>
              {selected
                ? formatIST(`${selected}T12:00:00+05:30`)
                : "Daily overview"}
            </h2>
            {selected ? (
              <>
                <div className="calendar-summary-grid">
                  <div className="calendar-summary">
                    <strong>{selectedCounts.added}</strong>
                    <span>applications added</span>
                  </div>
                  <div className="calendar-summary">
                    <strong>{selectedCounts.filled}</strong>
                    <span>marked filled</span>
                  </div>
                </div>
                <div className="calendar-daily-score">
                  <div>
                    <span>Daily score</span>
                    <strong>
                      {selectedScore}/{dailyTarget}
                    </strong>
                  </div>
                  <p>
                    {selectedCounts.filled} applications filled against your
                    daily target of {dailyTarget}
                  </p>
                  <p>
                    Score = forms filled ÷ daily target. Filling more than the
                    target raises your score above it.
                  </p>
                  <div
                    className="calendar-score-track"
                    role="img"
                    aria-label={`Daily score: ${selectedScore} against a target of ${dailyTarget}`}
                  >
                    <span
                      style={{
                        width: `${Math.min(100, (selectedScore / dailyTarget) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                {selectedEvents.length ? (
                  <div className="event-list">
                    {selectedEvents.map((event) => {
                      const app = data.applications.find(
                        (item) =>
                          String(item._id) === String(event.applicationId),
                      );
                      return (
                        <article className="calendar-event" key={event.id}>
                          <i className={`event-marker ${event.kind}`} />
                          <div>
                            <strong>{event.title}</strong>
                            <small>
                              {app?.role} ·{" "}
                              {formatIST(event.date, { time: true })}
                            </small>
                            {app && (
                              <a
                                href={app.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Open link <ArrowRight size={12} />
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="muted-copy">Nothing tracked on this day yet.</p>
                )}
              </>
            ) : (
              <>
                <div className="calendar-summary-grid">
                  <div className="calendar-summary">
                    <strong>{todayCounts.added}</strong>
                    <span>applications added</span>
                  </div>
                  <div className="calendar-summary">
                    <strong>{todayCounts.filled}</strong>
                    <span>marked filled</span>
                  </div>
                </div>
                <div className="calendar-daily-score">
                  <div>
                    <span>Today&apos;s score</span>
                    <strong>
                      {todayScore}/{dailyTarget}
                    </strong>
                  </div>
                  <p>
                    {todayCounts.filled} applications filled against your daily
                    target of {dailyTarget}
                  </p>
                  <p>
                    Score = forms filled ÷ daily target. Filling more than the
                    target raises your score above it.
                  </p>
                  <div
                    className="calendar-score-track"
                    role="img"
                    aria-label={`Daily score: ${todayScore} against a target of ${dailyTarget}`}
                  >
                    <span
                      style={{
                        width: `${Math.min(100, (todayScore / dailyTarget) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <p className="muted-copy">
                  Select a date to see application activity and upcoming
                  deadlines.
                </p>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

function AnalyticsPage() {
  const [days, setDays] = useState(7);
  const {
    data: dashboard,
    isLoading,
    error,
  } = useResource(["dashboard", "analytics", days], `/dashboard?days=${days}`);
  const stats = dashboard?.stats || {};
  const activity = dashboard?.activity || [];
  const dailyTarget = stats.target || 5;
  const sourceBreakdown = stats.sourceBreakdown || [];
  const workModeBreakdown = stats.workModeBreakdown || [];
  const totalFilledInPeriod = activity.reduce(
    (total, day) => total + day.filled,
    0,
  );
  const previousActivity = dashboard?.previousActivity || [];
  const previousFilledInPeriod = previousActivity.reduce(
    (total, day) => total + day.filled,
    0,
  );
  const filledChange = totalFilledInPeriod - previousFilledInPeriod;
  const filledChangeLabel = previousFilledInPeriod
    ? `${filledChange > 0 ? "+" : ""}${Math.round((filledChange / previousFilledInPeriod) * 100)}%`
    : totalFilledInPeriod
      ? "New"
      : "0%";
  const filledChangeDetail = `${totalFilledInPeriod} this period · ${previousFilledInPeriod} previous ${days} days`;
  const goalDays = activity.filter((day) => day.filled >= dailyTarget).length;
  const averageDailyScore = activity.length
    ? getAverageDailyRating(totalFilledInPeriod, dailyTarget)
    : "0.0";
  const bestDay = activity.reduce(
    (best, day) => (day.filled > (best?.filled ?? 0) ? day : best),
    null,
  );
  const statuses = [
    { name: "Pending", value: stats.pending || 0, color: "#c89a4b" },
    { name: "Filled", value: stats.filled || 0, color: "#56a78a" },
    { name: "Not working", value: stats.notWorking || 0, color: "#cf7979" },
  ];
  if (error) return <ErrorState message={error.message} />;
  return (
    <>
      <PageHeading
        eyebrow="YOUR MOMENTUM"
        title="Analytics"
        description="See what is moving, where you are finding roles, and what your opportunities offer."
      />
      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="stats-grid analytics-stats">
            <article className="stat-card">
              <div className="stat-top">
                <span>Total tracked</span>
                <span className="stat-icon">
                  <BriefcaseBusiness size={16} />
                </span>
              </div>
              <strong>{stats.total || 0}</strong>
              <small>Applications in your workspace</small>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span>Completion rate</span>
                <span className="stat-icon">
                  <Check size={16} />
                </span>
              </div>
              <strong>{stats.completion || 0}%</strong>
              <small>Forms confirmed as submitted</small>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span>Average package</span>
                <span className="stat-icon">
                  <TrendingUp size={16} />
                </span>
              </div>
              <strong>
                {stats.averagePackageLpa != null
                  ? `${stats.averagePackageLpa.toFixed(1)} LPA`
                  : "—"}
              </strong>
              <small>
                {stats.highestPackageLpa != null
                  ? `Highest ${stats.highestPackageLpa} LPA · full-time roles`
                  : "Across full-time opportunities"}
              </small>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span>PPO offers</span>
                <span className="stat-icon">
                  <BriefcaseBusiness size={16} />
                </span>
              </div>
              <strong>{stats.ppoCount ?? 0}</strong>
              <small>
                {stats.averagePpoLpa != null
                  ? `Average offer ${stats.averagePpoLpa.toFixed(1)} LPA`
                  : "Internships with a recorded PPO"}
              </small>
            </article>
          </div>
          <section className="analytics-insights">
            <div className="analytics-insights-heading">
              <div>
                <h2>Filling insights</h2>
                <p>
                  Progress toward your {dailyTarget}-form daily target · last{" "}
                  {days} days
                </p>
              </div>
            </div>
            <div className="analytics-insights-grid">
              <article className="analytics-insight-card">
                <span>Applications filled</span>
                <strong>{totalFilledInPeriod}</strong>
                <small>During the selected period</small>
              </article>
              <article className="analytics-insight-card">
                <span>Average daily rating</span>
                <strong>
                  {averageDailyScore}
                  <small>/10</small>
                </strong>
                <small>Period filled ÷ daily target · capped at 10</small>
              </article>
              <article className="analytics-insight-card">
                <span>Target-hit days</span>
                <strong>
                  {goalDays}
                  <small>/{days}</small>
                </strong>
                <small>Days with {dailyTarget}+ forms filled</small>
              </article>
              <article className="analytics-insight-card">
                <span>Best day</span>
                <strong>{bestDay?.filled || "—"}</strong>
                <small>
                  {bestDay?.filled
                    ? `${formatIST(`${bestDay.date}T12:00:00+05:30`)} · forms filled`
                    : "No forms filled in this period"}
                </small>
              </article>
              <article className="analytics-insight-card">
                <span>Filled vs previous period</span>
                <strong
                  className={
                    filledChange > 0
                      ? "analytics-change-positive"
                      : filledChange < 0
                        ? "analytics-change-negative"
                        : ""
                  }
                >
                  {filledChangeLabel}
                </strong>
                <small>{filledChangeDetail}</small>
              </article>
            </div>
          </section>
          <div className="dashboard-grid analytics-charts">
            <section className="card chart-card">
              <div className="card-heading">
                <div>
                  <h2>Application activity</h2>
                  <p>
                    Applications added and forms filled in the last {days} days
                    · dashed line shows your daily target
                  </p>
                </div>
                <select
                  className="analytics-period-select"
                  aria-label="Analytics date range"
                  value={days}
                  onChange={(event) => setDays(Number(event.target.value))}
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                </select>
              </div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={activity}
                    margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 4"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="date"
                      interval={days === 30 ? 4 : 0}
                      tickFormatter={(value) =>
                        new Date(`${value}T12:00:00+05:30`).toLocaleDateString(
                          "en-IN",
                          days === 7
                            ? { timeZone: "Asia/Kolkata", weekday: "short" }
                            : {
                                timeZone: "Asia/Kolkata",
                                day: "numeric",
                                month: "short",
                              },
                        )
                      }
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                      }}
                      labelFormatter={(value) =>
                        formatIST(`${value}T12:00:00+05:30`)
                      }
                    />
                    <Bar
                      dataKey="added"
                      name="Added"
                      fill="#6578e6"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="filled"
                      name="Filled"
                      fill="#5caf8e"
                      radius={[4, 4, 0, 0]}
                    />
                    <ReferenceLine
                      y={dailyTarget}
                      ifOverflow="extendDomain"
                      stroke="#d6a64c"
                      strokeDasharray="4 4"
                      label={{
                        value: "Daily target",
                        fill: "#a47d36",
                        position: "insideTopLeft",
                        fontSize: 9,
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="card chart-card status-chart-card">
              <div className="card-heading">
                <div>
                  <h2>Status distribution</h2>
                  <p>Where your applications stand</p>
                </div>
              </div>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statuses}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={66}
                      outerRadius={90}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {statuses.map((item) => (
                        <Cell key={item.name} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <strong>{stats.total || 0}</strong>
                  <span>Total</span>
                </div>
              </div>
              <div className="status-legend">
                {statuses.map((item) => (
                  <span key={item.name}>
                    <i style={{ background: item.color }} />
                    {item.name}
                    <small>
                      {stats.total
                        ? `${Math.round((item.value / stats.total) * 100)}%`
                        : "0%"}
                    </small>
                    <strong>{item.value}</strong>
                  </span>
                ))}
              </div>
            </section>
          </div>
          <div className="analytics-breakdown-grid">
            <AnalyticsBreakdown
              title="Opportunity mix"
              description="Internships and full-time roles"
              items={[
                {
                  name: "Internships",
                  value: stats.internships || 0,
                  icon: Users,
                },
                {
                  name: "Full-time jobs",
                  value: stats.jobs || 0,
                  icon: BriefcaseBusiness,
                },
              ]}
            />
            <AnalyticsBreakdown
              title="Application sources"
              description="Based on applications with a source recorded"
              items={sourceBreakdown}
            />
            <AnalyticsBreakdown
              title="Work mode"
              description="Based on applications with a work mode recorded"
              items={workModeBreakdown}
            />
          </div>
        </>
      )}
    </>
  );
}

function AnalyticsBreakdown({ title, description, items }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return (
    <section className="card type-summary analytics-breakdown-card">
      <div className="card-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <div className="mix-row" key={item.name}>
            <span>
              {Icon && <Icon size={15} />}
              {item.name}
            </span>
            <div
              className="mix-track"
              role="img"
              aria-label={`${item.name}: ${item.value} of ${total}`}
            >
              <i
                className={index % 2 ? "mix-green" : ""}
                style={{
                  width: `${total ? (item.value / total) * 100 : 0}%`,
                }}
              />
            </div>
            <strong>{item.value}</strong>
          </div>
        );
      })}
      {!total && (
        <p className="analytics-breakdown-empty">No data to break down yet.</p>
      )}
    </section>
  );
}

function ActivityPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useResource(
    ["activity", page],
    `/activity?page=${page}`,
  );
  const activities = data?.activities || [];
  const pageSize = data?.limit || 20;
  const groups = useMemo(
    () =>
      activities.reduce((result, activity) => {
        const key = istDateKey(activity.occurredAt);
        (result[key] ||= []).push(activity);
        return result;
      }, {}),
    [activities],
  );
  return (
    <>
      <PageHeading
        eyebrow="THE LITTLE WINS"
        title="Activity"
        description="A timeline of the work you’ve put into your search."
      />
      {error ? (
        <ErrorState message={error.message} />
      ) : isLoading ? (
        <div className="card skeleton activity-card" />
      ) : activities.length ? (
        <section className="card activity-card">
          {Object.entries(groups).map(([date, entries]) => (
            <div className="activity-group" key={date}>
              <h2>
                {date === istDateKey(new Date())
                  ? "Today"
                  : formatIST(`${date}T12:00:00+05:30`)}
              </h2>
              <div className="activity-list">
                {entries.map((item) => (
                  <article className="activity-item" key={item._id}>
                    <span className={`activity-marker ${item.action}`}>
                      <ActivityIcon size={14} />
                    </span>
                    <div className="activity-copy">
                      <p>
                        {activityActionText[item.action] || "Updated"}{" "}
                        <strong>{item.companyName}</strong>
                      </p>
                      <span>{item.role}</span>
                    </div>
                    <time>{formatIST(item.occurredAt, { time: true })}</time>
                  </article>
                ))}
              </div>
            </div>
          ))}
          <div className="pagination">
            <span>
              Showing {data.total ? (page - 1) * pageSize + 1 : 0}–
              {Math.min(page * pageSize, data.total || 0)} of {data.total || 0}{" "}
              activities
            </span>
            {data.pages > 1 && (
              <div>
                <span>
                  Page {page} of {data.pages}
                </span>
                <button
                  className="icon-button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                  aria-label="Previous activity page"
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  className="icon-button"
                  disabled={page >= data.pages}
                  onClick={() => setPage((value) => value + 1)}
                  aria-label="Next activity page"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            )}
          </div>
        </section>
      ) : (
        <EmptyState
          title="Your story starts here"
          description="Application updates will appear here as you go."
        />
      )}
    </>
  );
}

function SettingsPage({ user, onUpdate, theme, setTheme, onLogout }) {
  const [target, setTarget] = useState(user?.preferences?.dailyTarget || 5);
  const [message, setMessage] = useState("");
  const [sessionActionError, setSessionActionError] = useState("");
  const [revokingSessionId, setRevokingSessionId] = useState("");
  const queryClient = useQueryClient();
  const {
    data: sessionData,
    isLoading: sessionsLoading,
    error: sessionsError,
  } = useResource(["auth-sessions"], "/auth/sessions");
  const sessions = sessionData?.sessions || [];

  async function logoutSession(session) {
    setSessionActionError("");
    setRevokingSessionId(session.id);
    try {
      await api(`/auth/sessions/${session.id}`, { method: "DELETE" });
      if (session.current) {
        await onLogout();
      } else {
        await queryClient.invalidateQueries({ queryKey: ["auth-sessions"] });
      }
    } catch (error) {
      setSessionActionError(error.message);
    } finally {
      setRevokingSessionId("");
    }
  }

  async function saveTarget(event) {
    event.preventDefault();
    try {
      const { user: updated } = await api("/profile", {
        method: "PATCH",
        body: JSON.stringify({ dailyTarget: Number(target), theme }),
      });
      onUpdate(updated);
      setMessage("Preferences saved");
    } catch (error) {
      setMessage(error.message);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="MAKE IT YOURS"
        title="Settings"
        description="A few small choices to make ApplyTrack feel like yours."
      />
      <section className="card settings-card">
        <div className="settings-section">
          <div>
            <h2>Appearance</h2>
            <p>Choose a comfortable theme for your workspace.</p>
          </div>
          <div className="theme-options">
            <button
              className={theme === "light" ? "selected" : ""}
              onClick={() => setTheme("light")}
            >
              <Sun size={17} /> Light
            </button>
            <button
              className={theme === "dark" ? "selected" : ""}
              onClick={() => setTheme("dark")}
            >
              <Moon size={17} /> Dark
            </button>
          </div>
        </div>
        <form onSubmit={saveTarget}>
          <div className="settings-section">
            <div>
              <h2>Daily target</h2>
              <p>Set how many application forms you aim to fill each day.</p>
            </div>
            <div className="target-input">
              <input
                type="number"
                min="1"
                max="100"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
              />
              <span>filled / day</span>
            </div>
          </div>
          <div className="settings-footer">
            <span>{message}</span>
            <button className="button primary">Save preferences</button>
          </div>
        </form>
        <div className="settings-section">
          <div>
            <h2>Time zone</h2>
            <p>All application timestamps display in Indian Standard Time.</p>
          </div>
          <span className="timezone-chip">Asia/Kolkata · IST</span>
        </div>
        <section
          className="sessions-section"
          aria-labelledby="sessions-heading"
        >
          <div className="sessions-heading">
            <div>
              <h2 id="sessions-heading">Active devices</h2>
              <p>
                {sessionsLoading
                  ? "Loading signed-in devices…"
                  : sessionsError
                    ? "Couldn’t load signed-in devices"
                    : `${sessions.length} ${sessions.length === 1 ? "device" : "devices"} signed in to your account`}
              </p>
            </div>
          </div>
          {sessionActionError && (
            <p className="session-error" role="alert">
              {sessionActionError}
            </p>
          )}
          {sessionsLoading ? (
            <p className="sessions-message">Loading devices…</p>
          ) : sessionsError ? (
            <p className="session-error" role="alert">
              Couldn’t load active devices: {sessionsError.message}
            </p>
          ) : sessions.length ? (
            <div className="session-list">
              {sessions.map((session) => {
                const details = describeSession(session.userAgent);
                const DeviceIcon =
                  details.device === "Mobile" || details.device === "Tablet"
                    ? Smartphone
                    : Monitor;
                return (
                  <div className="session-item" key={session.id}>
                    <span className="session-device-icon">
                      <DeviceIcon size={18} />
                    </span>
                    <div className="session-copy">
                      <div className="session-title">
                        <strong>{details.device}</strong>
                        {session.current && (
                          <span className="current-session-badge">
                            This device
                          </span>
                        )}
                      </div>
                      <span>
                        {details.browser} on {details.platform}
                      </span>
                      <small>
                        Signed in {formatSessionDate(session.createdAt)} · Last
                        active {formatSessionDate(session.lastActiveAt)}
                      </small>
                    </div>
                    <button
                      className="session-revoke"
                      type="button"
                      disabled={revokingSessionId !== ""}
                      onClick={() => logoutSession(session)}
                    >
                      {revokingSessionId === session.id
                        ? "Logging out…"
                        : "Log out"}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="sessions-message">
              No active device sessions were found.
            </p>
          )}
        </section>
      </section>
    </>
  );
}

function ProfilePage({ user, onUpdate }) {
  const [name, setName] = useState(user?.name || "");
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    try {
      const { user: updated } = await api("/profile", {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      onUpdate((current) => ({ ...current, ...updated }));
      setMessage("Profile updated");
    } catch (error) {
      setMessage(error.message);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title="Profile"
        description="Manage the details associated with your workspace."
      />
      <section className="card profile-card">
        <div className="profile-avatar">
          {user?.name?.slice(0, 1).toUpperCase()}
        </div>
        <form onSubmit={submit} className="profile-form">
          <label>
            <span>
              Full name{" "}
              <span className="required-asterisk" aria-hidden="true">
                *
              </span>
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={80}
            />
          </label>
          <label>
            Email address
            <input value={user?.email || ""} readOnly />
          </label>
          <div className="settings-footer">
            <span>{message}</span>
            <button className="button primary">Save changes</button>
          </div>
        </form>
      </section>
    </>
  );
}

function ErrorState({ message }) {
  return (
    <div className="error-state">
      <CircleHelp size={18} />
      <div>
        <strong>Couldn’t load this view</strong>
        <p>{message}</p>
      </div>
    </div>
  );
}

function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <BriefcaseBusiness size={20} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="table-skeleton">
      {[1, 2, 3, 4, 5].map((item) => (
        <div key={item}>
          <i />
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}

function NotFound() {
  return (
    <div className="not-found">
      <span>404</span>
      <h1>This page is off the map.</h1>
      <p>The page you’re looking for doesn’t exist.</p>
      <Link className="button primary" to="/dashboard">
        Back to overview <ArrowRight size={15} />
      </Link>
    </div>
  );
}

export default App;
