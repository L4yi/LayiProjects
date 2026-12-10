import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, ArrowRight } from "lucide-react";

const COMMAND_ITEMS = [
  { label: "Overview Dashboard", group: "Navigation", to: "/dashboard", keywords: "home summary kpi" },
  { label: "Add New Product", group: "Products", to: "/dashboard/products/create", keywords: "create item sku physical digital" },
  { label: "All Products", group: "Products", to: "/dashboard/products", keywords: "catalog inventory" },
  { label: "Categories", group: "Products", to: "/dashboard/categories", keywords: "collections" },
  { label: "Orders", group: "Operations", to: "/dashboard/orders", keywords: "fulfillment proof shipping" },
  { label: "Customers CRM", group: "Customers", to: "/dashboard/customers", keywords: "vip ltv buyers" },
  { label: "Product Reviews", group: "Customers", to: "/dashboard/reviews", keywords: "moderation ratings" },
  { label: "Customize Storefront", group: "Storefront", to: "/dashboard/storefront", keywords: "theme builder ai magic setup" },
  { label: "Custom Domains", group: "Storefront", to: "/dashboard/storefront/domains", keywords: "dns cname ssl" },
  { label: "Store Analytics", group: "Analytics", to: "/dashboard/analytics", keywords: "funnel revenue traffic" },
  { label: "Discounts & Vouchers", group: "Marketing", to: "/dashboard/marketing", keywords: "coupons promos" },
  { label: "Email Campaigns", group: "Marketing", to: "/dashboard/marketing/campaigns", keywords: "newsletter credits" },
  { label: "Boosts Marketplace", group: "Growth", to: "/dashboard/boosts", keywords: "extensions shipbubble cart recovery" },
  { label: "Wallet & Payouts", group: "Finances", to: "/dashboard/finances", keywords: "balance withdraw nuban" },
  { label: "Ledger Transactions", group: "Finances", to: "/dashboard/finances/transactions", keywords: "journal entries" },
  { label: "Payment Pages", group: "Finances", to: "/dashboard/payment-links", keywords: "pay links checkout" },
  { label: "Invoices", group: "Finances", to: "/dashboard/invoices", keywords: "billing partial deposit" },
  { label: "Refer & Earn", group: "Growth", to: "/dashboard/referrals", keywords: "commission affiliate" },
  { label: "Delivery & Shipping Zones", group: "Settings", to: "/dashboard/settings/shipping", keywords: "flat rate pickup" },
  { label: "Payment Settings & Fee Split", group: "Settings", to: "/dashboard/settings/payment", keywords: "paystack manual transfer simulator" },
  { label: "Payout Bank Account (NUBAN)", group: "Settings", to: "/dashboard/settings/payouts", keywords: "bank account verify" },
  { label: "Team & Roles", group: "Settings", to: "/dashboard/settings/team", keywords: "staff invite rbac" },
  { label: "Billing & Plans", group: "Settings", to: "/dashboard/settings/billing", keywords: "pro elite upgrade" },
  { label: "Quick Actions Order", group: "Settings", to: "/dashboard/settings/dashboard", keywords: "shortcuts" },
];

const QUICK_CHIPS = [
  { label: "Wallet & Balance", to: "/dashboard/finances" },
  { label: "Delivery Zones", to: "/dashboard/settings/shipping" },
  { label: "Payment Settings", to: "/dashboard/settings/payment" },
  { label: "Payout Bank", to: "/dashboard/settings/payouts" },
];

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS.slice(0, 10);
    return COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const jump = (to) => {
    onClose();
    setQuery("");
    navigate(to);
  };

  return (
    <div className="tf-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="tf-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580, gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Search size={18} color="var(--tf-muted)" />
          <input
            autoFocus
            className="tf-input"
            style={{ border: "none", padding: "6px 0", background: "transparent" }}
            placeholder="Search settings, delivery, wallet, products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="tf-btn tf-btn-ghost" onClick={onClose} aria-label="Close search">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.to}
              type="button"
              className="tf-btn tf-btn-secondary"
              style={{ padding: "6px 11px" }}
              onClick={() => jump(chip.to)}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 340, overflowY: "auto" }}>
          {filtered.length === 0 ? (
            <div className="tf-label" style={{ padding: "18px 8px" }}>
              No matching pages or actions found.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.to}
                type="button"
                className="tf-nav-item"
                style={{ color: "var(--tf-ink)", fontWeight: 400 }}
                onClick={() => jump(item.to)}
              >
                <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span className="tf-label-bold">{item.label}</span>
                  <span className="tf-label">{item.group}</span>
                </span>
                <ArrowRight size={15} color="var(--tf-muted)" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
