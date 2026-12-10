import React, { useState, useEffect } from "react";
import { NavLink, Outlet, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BarChart3,
  Package,
  ShoppingBag,
  Users,
  Store,
  Megaphone,
  Zap,
  Wallet,
  Gift,
  Settings,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  ExternalLink,
  Moon,
  Sun,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useMerchant } from "../context/MerchantContext.jsx";
import { getV2Token } from "../api/v2Client.js";
import CommandPalette from "./CommandPalette.jsx";
import "../../styles/v2-console.css";

const NAV_GROUPS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, to: "/dashboard", end: true },
  { id: "analytics", label: "Analytics", icon: BarChart3, to: "/dashboard/analytics" },
  {
    id: "products",
    label: "Products",
    icon: Package,
    children: [
      { label: "All Products", to: "/dashboard/products", end: true },
      { label: "Categories", to: "/dashboard/categories" },
    ],
  },
  { id: "orders", label: "Orders", icon: ShoppingBag, to: "/dashboard/orders" },
  {
    id: "customers",
    label: "Customers",
    icon: Users,
    children: [
      { label: "All Customers", to: "/dashboard/customers" },
      { label: "Reviews", to: "/dashboard/reviews" },
    ],
  },
  {
    id: "storefront",
    label: "Storefront",
    icon: Store,
    children: [
      { label: "Customize", to: "/dashboard/storefront", end: true },
      { label: "Domains", to: "/dashboard/storefront/domains", pro: true },
    ],
  },
  {
    id: "marketing",
    label: "Marketing",
    icon: Megaphone,
    children: [
      { label: "Discounts", to: "/dashboard/marketing", end: true },
      { label: "Email Campaigns", to: "/dashboard/marketing/campaigns" },
    ],
  },
  { id: "boosts", label: "Boosts", icon: Zap, to: "/dashboard/boosts" },
  {
    id: "finances",
    label: "Finances",
    icon: Wallet,
    children: [
      { label: "Wallet & Payouts", to: "/dashboard/finances", end: true },
      { label: "Payment Pages", to: "/dashboard/payment-links" },
      { label: "Invoices", to: "/dashboard/invoices" },
    ],
  },
  { id: "referrals", label: "Refer & Earn", icon: Gift, to: "/dashboard/referrals" },
  { id: "settings", label: "Settings", icon: Settings, to: "/dashboard/settings" },
];

export default function MerchantLayout() {
  const {
    user,
    activeStore,
    stores,
    entitlements,
    notifications,
    loading,
    darkMode,
    setDarkMode,
    switchStore,
    logout,
  } = useMerchant();

  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    products: true,
    storefront: true,
    finances: true,
  });

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  if (!getV2Token()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (loading && !activeStore) {
    return (
      <div className="tf-v2-root" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="tf-card" style={{ alignItems: "center", minWidth: 280 }}>
          <div className="tf-brand-square">TF</div>
          <p className="tf-body-bold">Loading your merchant workspace...</p>
        </div>
      </div>
    );
  }

  const toggleGroup = (id) => {
    if (collapsed) {
      setCollapsed(false);
      setOpenGroups((prev) => ({ ...prev, [id]: true }));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const planTier = (entitlements?.plan_tier || activeStore?.plan_tier || "free").toUpperCase();
  const storefrontPath = activeStore?.slug ? `/s/${activeStore.slug}` : "/s/demo";

  return (
    <div className="tf-v2-root tf-shell">
      {mobileOpen && (
        <div
          className="tf-overlay"
          style={{ zIndex: 25 }}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`tf-sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-mobile-open" : ""}`}>
        <div className="tf-brand-row">
          <Link to="/dashboard" className="tf-brand-mark">
            <span className="tf-brand-square">TF</span>
            {!collapsed && (
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span className="tf-body-bold" style={{ lineHeight: 1.15 }}>TradeFlow</span>
                <span className="tf-label" style={{ lineHeight: 1.2 }}>
                  {activeStore?.name || "Merchant"}
                </span>
              </span>
            )}
          </Link>
          <button
            type="button"
            className="tf-btn tf-btn-ghost tf-mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="tf-nav-list" aria-label="Merchant menu">
          {NAV_GROUPS.map((item) => {
            const Icon = item.icon;
            if (!item.children) {
              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `tf-nav-item ${isActive ? "active" : ""}`}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="tf-nav-left">
                    <Icon size={18} />
                    {!collapsed && <span>{item.label}</span>}
                  </span>
                </NavLink>
              );
            }

            const isExpanded = Boolean(openGroups[item.id]) && !collapsed;
            const childActive = item.children.some((c) => location.pathname.startsWith(c.to));

            return (
              <div key={item.id}>
                <button
                  type="button"
                  className="tf-nav-group-btn"
                  style={childActive ? { color: "var(--tf-ink)" } : undefined}
                  onClick={() => toggleGroup(item.id)}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="tf-nav-left">
                    <Icon size={18} />
                    {!collapsed && <span>{item.label}</span>}
                  </span>
                  {!collapsed && (isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />)}
                </button>
                {isExpanded && (
                  <div className="tf-nav-sub">
                    {item.children.map((sub) => (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        end={sub.end}
                        className={({ isActive }) => `tf-nav-item ${isActive ? "active" : ""}`}
                      >
                        <span>{sub.label}</span>
                        {sub.pro && planTier === "FREE" && <span className="tf-pro-tag">Pro</span>}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="tf-card-subtle" style={{ marginTop: 12, padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="tf-label-bold">{planTier} Plan</span>
              <Link to="/dashboard/settings/billing" className="tf-label-bold" style={{ color: "var(--tf-emerald)", textDecoration: "none" }}>
                Upgrade
              </Link>
            </div>
            <Link
              to={storefrontPath}
              target="_blank"
              rel="noreferrer"
              className="tf-btn tf-btn-secondary"
              style={{ width: "100%", padding: "8px 10px" }}
            >
              <span>View Storefront</span>
              <ExternalLink size={14} />
            </Link>
          </div>
        )}
      </aside>

      <div className="tf-main">
        <header className="tf-topbar">
          <div className="tf-topbar-left">
            <button
              type="button"
              className="tf-btn tf-btn-ghost tf-mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <button
              type="button"
              className="tf-btn tf-btn-ghost"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>

            <button type="button" className="tf-cmd-trigger" onClick={() => setCmdOpen(true)}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Search size={15} />
                <span>Search settings, wallet, products...</span>
              </span>
              <span className="tf-kbd">Ctrl K</span>
            </button>
          </div>

          <div className="tf-topbar-right" style={{ position: "relative" }}>
            <button
              type="button"
              className="tf-btn tf-btn-ghost"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle color theme"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="tf-btn tf-btn-ghost"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setAccountOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {(notifications?.unread_count || 0) > 0 && (
                  <span className="tf-pro-tag">{notifications.unread_count}</span>
                )}
              </button>

              {notifOpen && (
                <div
                  className="tf-card"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "110%",
                    width: 320,
                    zIndex: 50,
                    boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
                  }}
                >
                  <div className="tf-body-bold">Notifications</div>
                  {(notifications?.recent || []).length === 0 ? (
                    <p className="tf-label">All caught up.</p>
                  ) : (
                    notifications.recent.slice(0, 5).map((n) => (
                      <div key={n.id} className="tf-card-subtle" style={{ padding: 10 }}>
                        <div className="tf-label-bold">{n.title}</div>
                        <div className="tf-label">{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="tf-btn tf-btn-secondary"
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setNotifOpen(false);
                }}
              >
                <span>{activeStore?.name || user?.full_name || "Account"}</span>
                <ChevronDown size={15} />
              </button>

              {accountOpen && (
                <div
                  className="tf-card"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "110%",
                    width: 260,
                    zIndex: 50,
                    boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
                    gap: 8,
                  }}
                >
                  <div>
                    <div className="tf-label-bold">{user?.full_name}</div>
                    <div className="tf-label">{user?.email}</div>
                  </div>

                  {stores.length > 1 && (
                    <div className="tf-field">
                      <label className="tf-label-bold">Switch Store</label>
                      <select
                        className="tf-select"
                        value={activeStore?.id || ""}
                        onChange={(e) => switchStore(e.target.value)}
                      >
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <Link to="/dashboard/finances" className="tf-nav-item">
                    <span>Wallet & Earnings</span>
                  </Link>
                  <Link to="/dashboard/settings" className="tf-nav-item">
                    <span>Settings</span>
                  </Link>
                  <Link to="/dashboard/settings/billing" className="tf-nav-item">
                    <span>Billing ({planTier})</span>
                  </Link>
                  <button
                    type="button"
                    className="tf-nav-item"
                    style={{ color: "var(--tf-danger)" }}
                    onClick={() => {
                      logout();
                      navigate("/login");
                    }}
                  >
                    <span className="tf-nav-left">
                      <LogOut size={16} />
                      <span>Sign Out</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="tf-content">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
