import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ExternalLink, Save, Globe } from "lucide-react";
import { storefrontApi, aiApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";

const THEME_PRESETS = [
  { key: "tradeflow-forest", label: "Forest", primary: "#11372A", background: "#FFFFFF", surface: "#F4F6F5", text: "#111827", accent: "#15803D" },
  { key: "modern-lagos", label: "Modern Lagos", primary: "#0F766E", background: "#FFFFFF", surface: "#F9FAFB", text: "#111827", accent: "#D97706" },
  { key: "onyx-studio", label: "Onyx", primary: "#111827", background: "#FFFFFF", surface: "#F3F4F6", text: "#111827", accent: "#11372A" },
  { key: "ivory-luxe", label: "Ivory", primary: "#3F2E26", background: "#FAF7F2", surface: "#F2ECE4", text: "#1F1A17", accent: "#8C5A3C" },
  { key: "emerald-market", label: "Emerald", primary: "#065F46", background: "#FFFFFF", surface: "#ECFDF5", text: "#064E3B", accent: "#10B981" },
];

const FEATURE_TOGGLES = [
  { key: "show_announcement_bar", label: "Announcement Bar" },
  { key: "show_search_bar", label: "Global Search Bar" },
  { key: "show_category_pills", label: "Category Filter Bar" },
  { key: "show_quick_view", label: "Quick View Modal" },
  { key: "show_wishlist_button", label: "Wishlist Button" },
  { key: "show_stock_badge", label: "Stock Level Badges" },
  { key: "show_low_stock_urgency", label: "Low Stock Urgency" },
  { key: "show_compare_at_price", label: "Compare-at Sale Price" },
  { key: "show_reviews", label: "Customer Reviews" },
  { key: "show_whatsapp_chat", label: "Floating WhatsApp Widget" },
  { key: "show_about_section", label: "About Us Section" },
  { key: "enable_guest_checkout", label: "Guest Checkout" },
  { key: "enable_order_notes", label: "Checkout Order Notes" },
  { key: "enable_pickup_option", label: "Local Store Pickup" },
];

export default function MerchantStorefront() {
  const { activeStore, refreshBootstrap, notify } = useMerchant();
  const [tab, setTab] = useState("theme");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedVersion, setPublishedVersion] = useState(0);

  const [draftConfig, setDraftConfig] = useState({
    preset: "tradeflow-forest",
    palette: { primary: "#11372A", secondary: "#111827", accent: "#15803D", background: "#FFFFFF", surface: "#F4F6F5", text: "#111827" },
    fonts: { heading: "Poppins", body: "Poppins" },
    layout: { header_style: "sticky_search", hero_style: "split_banner", product_grid_cols: 4, card_aspect_ratio: "4:5" },
    hero: { headline: "", subheadline: "", cta_label: "Shop Now", banner_url: "" },
    features: {},
  });
  const [aboutPageHtml, setAboutPageHtml] = useState("");
  const [socialLinks, setSocialLinks] = useState({ instagram: "", whatsapp: "", x: "", facebook: "" });

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiRunning, setAiRunning] = useState(false);

  const loadDraft = useCallback(async () => {
    setLoading(true);
    try {
      const res = await storefrontApi.getDraft();
      const d = res.data || {};
      if (d.draft_config) setDraftConfig((prev) => ({ ...prev, ...d.draft_config }));
      setPublishedVersion(d.published_version || 0);
      setAboutPageHtml(d.about_page_html || "");
      setSocialLinks({ instagram: "", whatsapp: "", x: "", facebook: "", ...(d.social_links || {}) });
    } catch (err) {
      notify(err.message || "Failed to load storefront config.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadDraft();
  }, [loadDraft]);

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await storefrontApi.updateDraft({
        draft_config: draftConfig,
        about_page_html: aboutPageHtml,
        social_links: socialLinks,
      });
      notify("Draft storefront configuration saved.");
      refreshBootstrap();
    } catch (err) {
      notify(err.message || "Failed to save draft.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await storefrontApi.updateDraft({
        draft_config: draftConfig,
        about_page_html: aboutPageHtml,
        social_links: socialLinks,
      });
      const res = await storefrontApi.publish();
      setPublishedVersion(res.data?.published_version || publishedVersion + 1);
      notify("Storefront configuration published live.");
      refreshBootstrap();
    } catch (err) {
      notify(err.message || "Failed to publish storefront.", "error");
    } finally {
      setPublishing(false);
    }
  };

  const handleAiMagic = async (e) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiRunning(true);
    try {
      const res = await aiApi.magicTheme(aiPrompt.trim());
      if (res.data?.draft_config) {
        setDraftConfig((prev) => ({ ...prev, ...res.data.draft_config }));
      } else {
        await loadDraft();
      }
      setAiModalOpen(false);
      setAiPrompt("");
      notify("AI Magic theme applied to your draft. Review and publish when ready.");
    } catch (err) {
      notify(err.message || "AI Magic Setup failed.", "error");
    } finally {
      setAiRunning(false);
    }
  };

  const applyPreset = (p) => {
    setDraftConfig((prev) => ({
      ...prev,
      preset: p.key,
      palette: { ...prev.palette, primary: p.primary, accent: p.accent, background: p.background, surface: p.surface, text: p.text },
    }));
  };

  const toggleFeature = (key) => {
    setDraftConfig((prev) => ({
      ...prev,
      features: { ...(prev.features || {}), [key]: !prev.features?.[key] },
    }));
  };

  if (loading) return <div className="tf-card"><p className="tf-label">Loading storefront builder...</p></div>;

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Storefront Customizer</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            Published version: v{publishedVersion}
          </p>
        </div>

        <div className="tf-page-actions">
          <button type="button" className="tf-btn tf-btn-secondary" onClick={() => setAiModalOpen(true)}>
            <Sparkles size={15} />
            <span>AI Magic Setup</span>
          </button>
          <Link to={`/s/${activeStore?.slug}`} target="_blank" rel="noreferrer" className="tf-btn tf-btn-secondary">
            <span>View Live Store</span>
            <ExternalLink size={15} />
          </Link>
          <button type="button" className="tf-btn tf-btn-secondary" disabled={saving} onClick={handleSaveDraft}>
            <Save size={15} />
            <span>{saving ? "Saving..." : "Save Draft"}</span>
          </button>
          <button type="button" className="tf-btn tf-btn-primary" disabled={publishing} onClick={handlePublish}>
            <Globe size={15} />
            <span>{publishing ? "Publishing..." : "Publish Live"}</span>
          </button>
        </div>
      </div>

      <div className="tf-tabs">
        <button type="button" className={`tf-tab ${tab === "theme" ? "active" : ""}`} onClick={() => setTab("theme")}>Theme & Aesthetics</button>
        <button type="button" className={`tf-tab ${tab === "features" ? "active" : ""}`} onClick={() => setTab("features")}>Storefront Features</button>
        <button type="button" className={`tf-tab ${tab === "details" ? "active" : ""}`} onClick={() => setTab("details")}>Social & Details</button>
        <button type="button" className={`tf-tab ${tab === "pages" ? "active" : ""}`} onClick={() => setTab("pages")}>About Page</button>
      </div>

      <div className="tf-grid-split">
        <section className="tf-card">
          {tab === "theme" && (
            <>
              <div>
                <h2 className="tf-heading" style={{ marginBottom: 10 }}>Presets</h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {THEME_PRESETS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      className={`tf-btn ${draftConfig.preset === p.key ? "tf-btn-primary" : "tf-btn-secondary"}`}
                      onClick={() => applyPreset(p)}
                    >
                      <span style={{ width: 12, height: 12, borderRadius: 4, background: p.primary, display: "inline-block" }} />
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="tf-grid-3">
                <div className="tf-field">
                  <label className="tf-label-bold">Primary Color</label>
                  <input type="color" className="tf-input" style={{ height: 42, padding: 4 }} value={draftConfig.palette?.primary || "#11372A"} onChange={(e) => setDraftConfig((prev) => ({ ...prev, palette: { ...prev.palette, primary: e.target.value } }))} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Accent Color</label>
                  <input type="color" className="tf-input" style={{ height: 42, padding: 4 }} value={draftConfig.palette?.accent || "#15803D"} onChange={(e) => setDraftConfig((prev) => ({ ...prev, palette: { ...prev.palette, accent: e.target.value } }))} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Background</label>
                  <input type="color" className="tf-input" style={{ height: 42, padding: 4 }} value={draftConfig.palette?.background || "#FFFFFF"} onChange={(e) => setDraftConfig((prev) => ({ ...prev, palette: { ...prev.palette, background: e.target.value } }))} />
                </div>
              </div>

              <div className="tf-grid-2">
                <div className="tf-field">
                  <label className="tf-label-bold">Hero Layout</label>
                  <select className="tf-select" value={draftConfig.layout?.hero_style || "split_banner"} onChange={(e) => setDraftConfig((prev) => ({ ...prev, layout: { ...prev.layout, hero_style: e.target.value } }))}>
                    <option value="split_banner">Split Banner</option>
                    <option value="centered_overlay">Centered Overlay</option>
                    <option value="minimal_catalog">Catalog First</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Product Grid Columns</label>
                  <select className="tf-select" value={draftConfig.layout?.product_grid_cols || 4} onChange={(e) => setDraftConfig((prev) => ({ ...prev, layout: { ...prev.layout, product_grid_cols: Number(e.target.value) } }))}>
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                    <option value={4}>4 Columns</option>
                  </select>
                </div>
              </div>

              <div className="tf-field">
                <label className="tf-label-bold">Hero Headline</label>
                <input className="tf-input" value={draftConfig.hero?.headline || ""} onChange={(e) => setDraftConfig((prev) => ({ ...prev, hero: { ...prev.hero, headline: e.target.value } }))} />
              </div>

              <div className="tf-field">
                <label className="tf-label-bold">Hero Subheadline</label>
                <input className="tf-input" value={draftConfig.hero?.subheadline || ""} onChange={(e) => setDraftConfig((prev) => ({ ...prev, hero: { ...prev.hero, subheadline: e.target.value } }))} />
              </div>

              <div className="tf-grid-2">
                <div className="tf-field">
                  <label className="tf-label-bold">Hero CTA Label</label>
                  <input className="tf-input" value={draftConfig.hero?.cta_label || "Shop Now"} onChange={(e) => setDraftConfig((prev) => ({ ...prev, hero: { ...prev.hero, cta_label: e.target.value } }))} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Announcement Text</label>
                  <input className="tf-input" value={draftConfig.features?.announcement_text || ""} onChange={(e) => setDraftConfig((prev) => ({ ...prev, features: { ...prev.features, announcement_text: e.target.value } }))} />
                </div>
              </div>
            </>
          )}

          {tab === "features" && (
            <div className="tf-grid-2">
              {FEATURE_TOGGLES.map((item) => (
                <label key={item.key} className="tf-switch tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", padding: "12px 14px" }}>
                  <span className="tf-label-bold">{item.label}</span>
                  <input type="checkbox" checked={Boolean(draftConfig.features?.[item.key])} onChange={() => toggleFeature(item.key)} />
                  <span className="tf-switch-track" />
                </label>
              ))}
            </div>
          )}

          {tab === "details" && (
            <div className="tf-grid-2">
              <div className="tf-field">
                <label className="tf-label-bold">WhatsApp Number</label>
                <input className="tf-input" placeholder="2348012345678" value={draftConfig.features?.whatsapp_number || socialLinks.whatsapp || ""} onChange={(e) => {
                  setSocialLinks((prev) => ({ ...prev, whatsapp: e.target.value }));
                  setDraftConfig((prev) => ({ ...prev, features: { ...prev.features, whatsapp_number: e.target.value } }));
                }} />
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">Instagram Handle</label>
                <input className="tf-input" placeholder="@yourstore" value={socialLinks.instagram || ""} onChange={(e) => setSocialLinks((prev) => ({ ...prev, instagram: e.target.value }))} />
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">X / Twitter</label>
                <input className="tf-input" placeholder="@yourstore" value={socialLinks.x || ""} onChange={(e) => setSocialLinks((prev) => ({ ...prev, x: e.target.value }))} />
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">Facebook Page</label>
                <input className="tf-input" placeholder="https://facebook.com/..." value={socialLinks.facebook || ""} onChange={(e) => setSocialLinks((prev) => ({ ...prev, facebook: e.target.value }))} />
              </div>
            </div>
          )}

          {tab === "pages" && (
            <div className="tf-field">
              <label className="tf-label-bold">About Us Page Content</label>
              <textarea
                className="tf-textarea"
                rows={8}
                placeholder="Tell customers about your craft, sourcing, and delivery commitment..."
                value={aboutPageHtml}
                onChange={(e) => setAboutPageHtml(e.target.value)}
              />
            </div>
          )}
        </section>

        {/* Live Theme Preview */}
        <section className="tf-card" style={{ position: "sticky", top: 84 }}>
          <h2 className="tf-heading">Live Preview</h2>
          <div
            style={{
              borderRadius: 12,
              overflow: "hidden",
              background: draftConfig.palette?.background || "#FFFFFF",
              color: draftConfig.palette?.text || "#111827",
              border: "1px solid var(--tf-line)",
            }}
          >
            {draftConfig.features?.show_announcement_bar && (
              <div style={{ background: draftConfig.palette?.primary || "#11372A", color: "#FFFFFF", padding: "8px 12px", fontSize: 13, fontWeight: 700 }}>
                {draftConfig.features?.announcement_text || "Nationwide delivery available"}
              </div>
            )}
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{activeStore?.name}</span>
                <span style={{ fontSize: 13, color: "var(--tf-muted)" }}>Cart (0)</span>
              </div>
              <div style={{ background: draftConfig.palette?.surface || "#F4F6F5", borderRadius: 10, padding: 18 }}>
                <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>
                  {draftConfig.hero?.headline || `Welcome to ${activeStore?.name}`}
                </div>
                <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 14 }}>
                  {draftConfig.hero?.subheadline || "Discover curated products with fast nationwide delivery."}
                </div>
                <span
                  style={{
                    display: "inline-block",
                    background: draftConfig.palette?.primary || "#11372A",
                    color: "#FFFFFF",
                    padding: "8px 14px",
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {draftConfig.hero?.cta_label || "Shop Now"}
                </span>
              </div>
            </div>
          </div>
          <Link to="/dashboard/settings/shipping" className="tf-btn tf-btn-secondary">
            Manage Shipping Zones
          </Link>
        </section>
      </div>

      {/* AI Magic Setup Modal */}
      {aiModalOpen && (
        <div className="tf-overlay" onClick={() => setAiModalOpen(false)}>
          <form className="tf-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAiMagic}>
            <h2 className="tf-heading">AI Magic Theme Setup</h2>
            <p className="tf-label">Describe your brand aesthetic. AI updates your draft configuration only so you can preview before publishing.</p>
            <textarea
              className="tf-textarea"
              required
              placeholder="Example: Minimalist Lagos linen fashion house with deep forest tones and warm editorial hero copy"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className="tf-btn tf-btn-secondary" onClick={() => setAiModalOpen(false)}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={aiRunning}>
                <Sparkles size={15} />
                <span>{aiRunning ? "Generating..." : "Generate Theme"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
