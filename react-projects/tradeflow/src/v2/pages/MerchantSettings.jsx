import React, { useState, useEffect, useCallback } from "react";
import { NavLink, useParams } from "react-router-dom";
import { Plus, Trash2, ArrowUp, ArrowDown, Check } from "lucide-react";
import { shippingApi, financeApi, settingsApi, bootstrapApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo, nairaToKobo, calculateFeeSplit } from "../utils/money.js";

const SETTINGS_NAV = [
  { key: "general", label: "General", to: "/dashboard/settings" },
  { key: "shipping", label: "Delivery & Shipping", to: "/dashboard/settings/shipping" },
  { key: "payment", label: "Payments & Fee Split", to: "/dashboard/settings/payment" },
  { key: "payouts", label: "Payout Bank (NUBAN)", to: "/dashboard/settings/payouts" },
  { key: "team", label: "Team & Roles", to: "/dashboard/settings/team" },
  { key: "billing", label: "Billing & Plans", to: "/dashboard/settings/billing" },
  { key: "dashboard", label: "Quick Actions", to: "/dashboard/settings/dashboard" },
];

const ALL_QUICK_ACTIONS = [
  { key: "add_product", label: "Add Product" },
  { key: "customize_storefront", label: "Customize Storefront" },
  { key: "create_payment_link", label: "Payment Link" },
  { key: "share_store_url", label: "Copy Store Link" },
  { key: "view_orders", label: "View Orders" },
  { key: "create_invoice", label: "New Invoice" },
  { key: "create_discount", label: "New Discount" },
  { key: "view_analytics", label: "Analytics" },
  { key: "email_campaign", label: "Email Campaign" },
  { key: "refer_earn", label: "Refer & Earn" },
];

const PLANS = [
  {
    key: "free",
    name: "Free",
    price: "₦0 / mo",
    perks: ["Up to 10 products", "2 images per product", "1 staff member", "Live subdomain + AI Magic Theme"],
  },
  {
    key: "pro",
    name: "Pro",
    price: "₦5,000 / mo",
    perks: ["Unlimited products", "Up to 5 staff members", "Custom Domain + SSL", "Manual Bank Transfer proofs", "Pro Funnel Analytics"],
  },
  {
    key: "elite",
    name: "Elite",
    price: "₦15,000 / mo",
    perks: ["Unlimited products & staff", "All Pro features included", "AI Store Intelligence", "Abandoned Cart Recovery & Boosts"],
  },
];

export default function MerchantSettings() {
  const { section = "general" } = useParams();
  const { activeStore, user, entitlements, quickActions, hasFeature, getLimit, refreshBootstrap, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  // Shipping Zones
  const [zones, setZones] = useState([]);
  const [zoneName, setZoneName] = useState("");
  const [regionCode, setRegionCode] = useState("NG-LA");
  const [zoneRateNaira, setZoneRateNaira] = useState("2500");
  const [isPickup, setIsPickup] = useState(false);
  const [pickupNote, setPickupNote] = useState("");

  // Payments & Fee Split Simulator
  const [feeMode, setFeeMode] = useState(activeStore?.fee_split_policy?.mode || "customer_100");
  const [customPct, setCustomPct] = useState(activeStore?.fee_split_policy?.custom_pct || 50);
  const [simOrderNaira, setSimOrderNaira] = useState("10000");
  const [paystackOn, setPaystackOn] = useState(true);
  const [manualOn, setManualOn] = useState(false);
  const [codOn, setCodOn] = useState(false);
  const [bankName, setBankName] = useState("");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");

  // Team
  const [team, setTeam] = useState([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState("staff");

  // Payout NUBAN
  const [nuban, setNuban] = useState("");
  const [bankCode, setBankCode] = useState("058");

  // Quick Actions
  const [orderedActions, setOrderedActions] = useState(quickActions.length ? quickActions : ALL_QUICK_ACTIONS.slice(0, 5).map((a) => a.key));

  const [saving, setSaving] = useState(false);

  const loadSectionData = useCallback(async () => {
    try {
      if (section === "shipping") {
        const res = await shippingApi.listZones();
        setZones(Array.isArray(res.data) ? res.data : []);
      } else if (section === "team") {
        const res = await settingsApi.listTeam();
        setTeam(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      notify(err.message || "Failed to load settings.", "error");
    }
  }, [section, notify]);

  useEffect(() => {
    loadSectionData();
  }, [loadSectionData]);

  useEffect(() => {
    if (activeStore?.fee_split_policy?.mode) {
      setFeeMode(activeStore.fee_split_policy.mode);
      setCustomPct(activeStore.fee_split_policy.custom_pct || 50);
    }
  }, [activeStore]);

  const simResult = calculateFeeSplit({
    subtotalMinor: nairaToKobo(simOrderNaira || 10000),
    feeSplitPolicy: { mode: feeMode, custom_pct: Number(customPct) || 0 },
  });

  const handleAddZone = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await shippingApi.createZone({
        name: zoneName.trim(),
        region_code: regionCode.trim(),
        rate_minor: isPickup ? 0 : nairaToKobo(zoneRateNaira),
        is_pickup: isPickup,
        pickup_instructions: pickupNote.trim(),
      });
      setZoneName("");
      setPickupNote("");
      notify("Shipping zone added.");
      loadSectionData();
    } catch (err) {
      notify(err.message || "Could not add shipping zone.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteZone = async (id) => {
    try {
      await shippingApi.deleteZone(id);
      notify("Shipping zone removed.");
      loadSectionData();
    } catch (err) {
      notify(err.message || "Delete failed.", "error");
    }
  };

  const handleSavePayments = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await financeApi.updatePaymentSettings({
        fee_split_policy: { mode: feeMode, custom_pct: feeMode === "custom" ? Number(customPct) : 0 },
        payment_channels: {
          paystack: paystackOn,
          manual_bank_transfer: manualOn,
          cod: codOn,
          bank_details: manualOn
            ? { bank_name: bankName, account_number: bankAccountNo, account_name: bankAccountName }
            : undefined,
        },
      });
      notify("Payment settings and fee split saved.");
      refreshBootstrap();
    } catch (err) {
      notify(err.message || "Failed to save payment settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleInviteTeam = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsApi.inviteMember({
        email: inviteEmail.trim(),
        full_name: inviteName.trim(),
        role: inviteRole,
      });
      setInviteEmail("");
      setInviteName("");
      notify("Team member added.");
      loadSectionData();
    } catch (err) {
      notify(err.message || "Invite failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUpgradePlan = async (planTier) => {
    setSaving(true);
    try {
      await settingsApi.upgradePlan(planTier);
      notify(`Store upgraded to ${planTier.toUpperCase()} plan.`);
      await refreshBootstrap();
    } catch (err) {
      notify(err.message || "Plan update failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyNuban = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await financeApi.verifyNuban({ nuban: nuban.trim(), bank_code: bankCode, is_primary: true });
      setNuban("");
      notify("NUBAN account verified.");
    } catch (err) {
      notify(err.message || "Verification failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  const moveAction = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= orderedActions.length) return;
    const copy = [...orderedActions];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setOrderedActions(copy);
  };

  const toggleAction = (key) => {
    setOrderedActions((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSaveQuickActions = async () => {
    setSaving(true);
    try {
      await bootstrapApi.updateQuickActions(orderedActions);
      notify("Dashboard Quick Actions saved.");
      refreshBootstrap();
    } catch (err) {
      notify(err.message || "Failed to save Quick Actions.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Settings</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Configure store operations, payments, shipping, team, and plans.</p>
        </div>
      </div>

      <div className="tf-settings-shell">
        <nav className="tf-card" style={{ padding: 10, gap: 4 }}>
          {SETTINGS_NAV.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.key === "general"}
              className={({ isActive }) => `tf-nav-item ${isActive ? "active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {section === "general" && (
            <section className="tf-card">
              <h2 className="tf-heading">Store & Account Details</h2>
              <div className="tf-grid-2">
                <div className="tf-field">
                  <label className="tf-label-bold">Store Name</label>
                  <input className="tf-input" readOnly value={activeStore?.name || ""} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Currency</label>
                  <input className="tf-input" readOnly value={currency} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Account Owner</label>
                  <input className="tf-input" readOnly value={user?.full_name || ""} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Account Email</label>
                  <input className="tf-input" readOnly value={user?.email || ""} />
                </div>
              </div>
              <div className="tf-card-subtle">
                <div className="tf-label-bold">Live Subdomain</div>
                <div className="tf-label">{activeStore?.subdomain_url || `https://${activeStore?.slug}.tradeflow.app`}</div>
              </div>
            </section>
          )}

          {section === "shipping" && (
            <>
              <form className="tf-card" onSubmit={handleAddZone}>
                <h2 className="tf-heading">Add Delivery Zone or Local Pickup</h2>
                <div className="tf-grid-3">
                  <div className="tf-field">
                    <label className="tf-label-bold">Zone Name</label>
                    <input className="tf-input" required placeholder="Lagos Mainland" value={zoneName} onChange={(e) => setZoneName(e.target.value)} />
                  </div>
                  <div className="tf-field">
                    <label className="tf-label-bold">Region Code</label>
                    <input className="tf-input" placeholder="NG-LA" value={regionCode} onChange={(e) => setRegionCode(e.target.value)} />
                  </div>
                  <div className="tf-field">
                    <label className="tf-label-bold">Flat Rate (₦)</label>
                    <input className="tf-input" type="number" min="0" disabled={isPickup} value={isPickup ? "0" : zoneRateNaira} onChange={(e) => setZoneRateNaira(e.target.value)} />
                  </div>
                </div>
                <label className="tf-switch">
                  <input type="checkbox" checked={isPickup} onChange={(e) => setIsPickup(e.target.checked)} />
                  <span className="tf-switch-track" />
                  <span className="tf-label-bold">Local Store Pickup (₦0 delivery fee)</span>
                </label>
                {isPickup && (
                  <div className="tf-field">
                    <label className="tf-label-bold">Pickup Instructions</label>
                    <input className="tf-input" placeholder="Pickup at 14 Admiralty Way, Lekki (Mon-Sat 9am-6pm)" value={pickupNote} onChange={(e) => setPickupNote(e.target.value)} />
                  </div>
                )}
                <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>
                  <Plus size={15} />
                  <span>{saving ? "Adding..." : "Add Zone"}</span>
                </button>
              </form>

              <section className="tf-card">
                <h2 className="tf-heading">Configured Zones ({zones.length})</h2>
                {zones.length === 0 ? (
                  <p className="tf-label">No delivery zones added yet.</p>
                ) : (
                  zones.map((z) => (
                    <div key={z.id} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div className="tf-label-bold">{z.name} {z.is_pickup ? "(Local Pickup)" : ""}</div>
                        <div className="tf-label">{z.region_code} | {formatKobo(z.rate_minor || 0, currency)}</div>
                      </div>
                      <button type="button" className="tf-btn tf-btn-danger" style={{ padding: "6px 10px" }} onClick={() => handleDeleteZone(z.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </section>
            </>
          )}

          {section === "payment" && (
            <form className="tf-card" onSubmit={handleSavePayments}>
              <h2 className="tf-heading">Transaction Fee Distribution</h2>
              <div className="tf-grid-2">
                {[
                  { key: "customer_100", label: "Customer Pays 100%" },
                  { key: "split_50_50", label: "Split 50 / 50" },
                  { key: "merchant_100", label: "Merchant Absorbs 100%" },
                  { key: "custom", label: "Custom Buyer Split %" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`tf-btn ${feeMode === opt.key ? "tf-btn-primary" : "tf-btn-secondary"}`}
                    onClick={() => setFeeMode(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {feeMode === "custom" && (
                <div className="tf-field" style={{ maxWidth: 260 }}>
                  <label className="tf-label-bold">Buyer Share (%)</label>
                  <input className="tf-input" type="number" min="0" max="100" value={customPct} onChange={(e) => setCustomPct(e.target.value)} />
                </div>
              )}

              {/* Live Breakdown Simulator */}
              <div className="tf-card-subtle">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <span className="tf-label-bold">Live Fee Breakdown Simulator</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="tf-label">Sample Order (₦)</span>
                    <input className="tf-input" type="number" style={{ width: 120, padding: "6px 10px" }} value={simOrderNaira} onChange={(e) => setSimOrderNaira(e.target.value)} />
                  </div>
                </div>
                <div className="tf-grid-3" style={{ marginTop: 8 }}>
                  <div>
                    <div className="tf-label">Estimated Gateway Fee</div>
                    <div className="tf-heading">{formatKobo(simResult.totalFeeMinor, currency)}</div>
                  </div>
                  <div>
                    <div className="tf-label">Buyer Pays at Checkout</div>
                    <div className="tf-heading">{formatKobo(simResult.buyerTotalMinor, currency)}</div>
                  </div>
                  <div>
                    <div className="tf-label">You Receive in Wallet</div>
                    <div className="tf-heading" style={{ color: "var(--tf-emerald)" }}>{formatKobo(simResult.merchantNetMinor, currency)}</div>
                  </div>
                </div>
              </div>

              <h2 className="tf-heading" style={{ marginTop: 6 }}>Checkout Channels</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label className="tf-switch">
                  <input type="checkbox" checked={paystackOn} onChange={(e) => setPaystackOn(e.target.checked)} />
                  <span className="tf-switch-track" />
                  <span className="tf-label-bold">Paystack Online Checkout (Cards, Transfer, USSD)</span>
                </label>

                <label className="tf-switch">
                  <input type="checkbox" checked={manualOn} onChange={(e) => setManualOn(e.target.checked)} />
                  <span className="tf-switch-track" />
                  <span className="tf-label-bold">
                    Manual Bank Transfer with Receipt Upload {!hasFeature("manual_bank_transfer") && <span className="tf-pro-tag">Pro</span>}
                  </span>
                </label>

                {manualOn && (
                  <div className="tf-grid-3">
                    <input className="tf-input" placeholder="Bank Name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
                    <input className="tf-input" placeholder="Account Number" value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} />
                    <input className="tf-input" placeholder="Account Name" value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} />
                  </div>
                )}

                <label className="tf-switch">
                  <input type="checkbox" checked={codOn} onChange={(e) => setCodOn(e.target.checked)} />
                  <span className="tf-switch-track" />
                  <span className="tf-label-bold">Cash on Delivery</span>
                </label>
              </div>

              <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>
                {saving ? "Saving..." : "Save Payment Settings"}
              </button>
            </form>
          )}

          {section === "payouts" && (
            <form className="tf-card" onSubmit={handleVerifyNuban}>
              <h2 className="tf-heading">Primary NUBAN Payout Bank</h2>
              <p className="tf-label">Verify a 10-digit Nigerian bank account via Paystack Name Enquiry.</p>
              <div className="tf-grid-2">
                <div className="tf-field">
                  <label className="tf-label-bold">Bank Code</label>
                  <select className="tf-select" value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
                    <option value="058">GTBank (058)</option>
                    <option value="044">Access Bank (044)</option>
                    <option value="057">Zenith Bank (057)</option>
                    <option value="011">First Bank (011)</option>
                    <option value="033">UBA (033)</option>
                    <option value="50515">Moniepoint MFB (50515)</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">10-Digit NUBAN</label>
                  <input className="tf-input" required pattern="\d{10}" maxLength={10} placeholder="0123456789" value={nuban} onChange={(e) => setNuban(e.target.value.replace(/\D/g, ""))} />
                </div>
              </div>
              <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>
                {saving ? "Verifying..." : "Verify & Save Account"}
              </button>
            </form>
          )}

          {section === "team" && (
            <>
              <form className="tf-card" onSubmit={handleInviteTeam}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h2 className="tf-heading">Invite Team Member</h2>
                  <span className="tf-label-bold">{team.length} / {getLimit("max_staff", 1)} seats used</span>
                </div>
                <div className="tf-grid-3">
                  <input className="tf-input" required placeholder="Full Name" value={inviteName} onChange={(e) => setInviteName(e.target.value)} />
                  <input className="tf-input" type="email" required placeholder="staff@store.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                  <select className="tf-select" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>
                  {saving ? "Inviting..." : "Add Member"}
                </button>
              </form>

              <section className="tf-card">
                <h2 className="tf-heading">Active Members</h2>
                {team.map((m) => (
                  <div key={m.user_id || m.email} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div className="tf-label-bold">{m.full_name}</div>
                      <div className="tf-label">{m.email}</div>
                    </div>
                    <span className="tf-chip tf-chip-success">{m.role}</span>
                  </div>
                ))}
              </section>
            </>
          )}

          {section === "billing" && (
            <div className="tf-grid-3">
              {PLANS.map((plan) => {
                const isCurrent = (entitlements?.plan_tier || "free") === plan.key;
                return (
                  <section key={plan.key} className="tf-card" style={isCurrent ? { outline: "2px solid #11372A" } : undefined}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h2 className="tf-heading">{plan.name}</h2>
                      {isCurrent && <span className="tf-chip tf-chip-success">Current</span>}
                    </div>
                    <div className="tf-display">{plan.price}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                      {plan.perks.map((perk) => (
                        <div key={perk} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Check size={15} color="var(--tf-emerald)" />
                          <span className="tf-label">{perk}</span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className={`tf-btn ${isCurrent ? "tf-btn-secondary" : "tf-btn-primary"}`}
                      disabled={isCurrent || saving}
                      onClick={() => handleUpgradePlan(plan.key)}
                    >
                      {isCurrent ? "Active Plan" : `Switch to ${plan.name}`}
                    </button>
                  </section>
                );
              })}
            </div>
          )}

          {section === "dashboard" && (
            <section className="tf-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 className="tf-heading">Overview Quick Actions</h2>
                <button type="button" className="tf-btn tf-btn-primary" disabled={saving} onClick={handleSaveQuickActions}>
                  {saving ? "Saving..." : "Save Order"}
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {orderedActions.map((key, idx) => {
                  const meta = ALL_QUICK_ACTIONS.find((a) => a.key === key);
                  if (!meta) return null;
                  return (
                    <div key={key} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="tf-label-bold">{meta.label}</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px" }} onClick={() => moveAction(idx, -1)}><ArrowUp size={14} /></button>
                        <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px" }} onClick={() => moveAction(idx, 1)}><ArrowDown size={14} /></button>
                        <button type="button" className="tf-btn tf-btn-danger" style={{ padding: "6px 10px" }} onClick={() => toggleAction(key)}>Remove</button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="tf-label-bold" style={{ marginTop: 8 }}>Available Shortcuts</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {ALL_QUICK_ACTIONS.filter((a) => !orderedActions.includes(a.key)).map((a) => (
                  <button key={a.key} type="button" className="tf-btn tf-btn-secondary" onClick={() => toggleAction(a.key)}>
                    + {a.label}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
