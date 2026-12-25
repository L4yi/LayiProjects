import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PageHeader, StatusModal } from "../components/common";
import { getSessionUser } from "../utils/session";
import {
    SELLING_CHANNELS,
    getBusinessStoreMeta,
    saveBusinessStoreMeta,
    markStorefrontPreviewed,
    toStoreSlug,
} from "../utils/businessSetup";
import { hasV2Session } from "../v2/api/v2Client";
import { storefrontApi } from "../v2/services/index";
import { mapV2StorefrontToMeta, mapMetaToV2StorefrontPatch } from "../utils/v2Adapters";

export default function StorefrontSettings() {
    const [sessionUser] = useState(() => getSessionUser());
    const initialMeta = getBusinessStoreMeta() || {};

    const [storeName, setStoreName] = useState(
        initialMeta.storeName || sessionUser?.storeName || "TradeFlow Store"
    );
    const [storeSlug, setStoreSlug] = useState(
        initialMeta.storeSlug || toStoreSlug(initialMeta.storeName || sessionUser?.storeName || "tradeflow-store")
    );
    const [announcementText, setAnnouncementText] = useState(initialMeta.announcementText || "");
    const [heroHeadline, setHeroHeadline] = useState(initialMeta.heroHeadline || "");
    const [heroSubheadline, setHeroSubheadline] = useState(initialMeta.heroSubheadline || "");
    const [supportPhone, setSupportPhone] = useState(initialMeta.supportPhone || sessionUser?.phone || "");
    const [storeAddress, setStoreAddress] = useState(initialMeta.storeAddress || sessionUser?.address || "");
    const [isPublished, setIsPublished] = useState(initialMeta.isPublished !== false);
    const [sellingChannels, setSellingChannels] = useState(
        Array.isArray(initialMeta.sellingChannels) && initialMeta.sellingChannels.length > 0
            ? initialMeta.sellingChannels
            : ["online"]
    );
    const [copiedLink, setCopiedLink] = useState(false);
    const [showSavedModal, setShowSavedModal] = useState(false);
    const [isSavingV2, setIsSavingV2] = useState(false);

    useEffect(() => {
        if (!hasV2Session()) return;
        let active = true;
        storefrontApi
            .getDraft()
            .then((res) => {
                if (!active || !res?.data) return;
                const merged = mapV2StorefrontToMeta(res.data, getBusinessStoreMeta() || {});
                if (merged.storeName) setStoreName(merged.storeName);
                if (merged.storeSlug) setStoreSlug(merged.storeSlug);
                if (merged.announcementText !== undefined) setAnnouncementText(merged.announcementText);
                if (merged.heroHeadline !== undefined) setHeroHeadline(merged.heroHeadline);
                if (merged.heroSubheadline !== undefined) setHeroSubheadline(merged.heroSubheadline);
                if (merged.supportPhone !== undefined) setSupportPhone(merged.supportPhone);
                if (merged.storeAddress !== undefined) setStoreAddress(merged.storeAddress);
                if (merged.isPublished !== undefined) setIsPublished(Boolean(merged.isPublished));
                saveBusinessStoreMeta(merged);
            })
            .catch(() => {
                // Keep local metadata cleanly when draft is unreachable
            });
        return () => {
            active = false;
        };
    }, []);

    const normalizedSlug = toStoreSlug(storeSlug || storeName);
    const relativeStorePath = `/s/${normalizedSlug}`;
    const fullStoreUrl =
        typeof window !== "undefined" ? `${window.location.origin}${relativeStorePath}` : relativeStorePath;

    const toggleChannel = (channelId) => {
        setSellingChannels((prev) => {
            if (prev.includes(channelId)) {
                return prev.length > 1 ? prev.filter((id) => id !== channelId) : prev;
            }
            return [...prev, channelId];
        });
    };

    const handleCopyStoreLink = async () => {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(fullStoreUrl);
            }
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 2200);
        } catch {
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 2200);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const saved = saveBusinessStoreMeta({
            storeName: storeName.trim() || "TradeFlow Store",
            storeSlug: normalizedSlug,
            announcementText: announcementText.trim(),
            heroHeadline: heroHeadline.trim(),
            heroSubheadline: heroSubheadline.trim(),
            supportPhone: supportPhone.trim(),
            storeAddress: storeAddress.trim(),
            isPublished,
            sellingChannels,
        });
        setStoreSlug(saved.storeSlug || normalizedSlug);

        if (hasV2Session()) {
            setIsSavingV2(true);
            try {
                await storefrontApi.updateDraft(mapMetaToV2StorefrontPatch(saved));
                if (isPublished) {
                    await storefrontApi.publish();
                }
            } catch {
                // Local meta remains synced while v2 sync is retried later
            } finally {
                setIsSavingV2(false);
            }
        }
        setShowSavedModal(true);
    };

    return (
        <>
            <div className="dashboard-body">
                <PageHeader
                    title="Online Storefront Settings"
                    subtitle="Manage your public store link, headline copy, and contact details."
                    rightContent={
                        <div className="storefront-header-ctas">
                            <button
                                type="button"
                                className="card-outline-btn"
                                onClick={handleCopyStoreLink}
                            >
                                <i className={`bi ${copiedLink ? "bi-check-lg" : "bi-link-45deg"}`}></i>
                                <span>{copiedLink ? "Link Copied" : "Copy Store Link"}</span>
                            </button>
                            <Link
                                to={relativeStorePath}
                                className="btn-add-entity"
                                onClick={() => markStorefrontPreviewed()}
                            >
                                <i className="bi bi-shop"></i>
                                <span>Open Storefront</span>
                            </Link>
                        </div>
                    }
                />

                {/* Shareable Store Link Card */}
                <div className="dashboard-card storefront-link-banner-card">
                    <div className="storefront-link-banner-left">
                        <div className="storefront-status-row">
                            <span className={`status-badge-pill ${isPublished ? "successful" : "processing"}`}>
                                {isPublished ? "Published" : "Preview Mode"}
                            </span>
                            <span className="storefront-url-code">{fullStoreUrl}</span>
                        </div>
                        <p className="storefront-link-helper">
                            Share this storefront address with shoppers to open your catalog directly at{" "}
                            <strong>{relativeStorePath}</strong>.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="card-outline-btn"
                        onClick={() => setIsPublished((prev) => !prev)}
                    >
                        {isPublished ? "Switch to Preview Mode" : "Publish Storefront"}
                    </button>
                </div>

                <form onSubmit={handleSave} className="storefront-settings-grid">
                    {/* Left: Store Identity & Messaging */}
                    <div className="dashboard-card storefront-settings-panel">
                        <h3 className="dash-card-title" style={{ marginBottom: "16px" }}>
                            Store Identity &amp; Banner
                        </h3>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfStoreName">
                                Store / Business Name
                            </label>
                            <input
                                id="sfStoreName"
                                type="text"
                                className="common-field-input"
                                placeholder="e.g. Layi Electronics"
                                value={storeName}
                                onChange={(e) => setStoreName(e.target.value)}
                            />
                        </div>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfStoreSlug">
                                Storefront URL Handle
                            </label>
                            <input
                                id="sfStoreSlug"
                                type="text"
                                className="common-field-input"
                                placeholder="layi-electronics"
                                value={storeSlug}
                                onChange={(e) => setStoreSlug(e.target.value)}
                            />
                            <span className="biz-slug-preview">
                                Public route: {relativeStorePath}
                            </span>
                        </div>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfAnnouncement">
                                Top Announcement Bar
                            </label>
                            <input
                                id="sfAnnouncement"
                                type="text"
                                className="common-field-input"
                                placeholder="e.g. Same-day dispatch within Abeokuta & Lagos"
                                value={announcementText}
                                onChange={(e) => setAnnouncementText(e.target.value)}
                            />
                        </div>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfHeroHeadline">
                                Storefront Hero Headline
                            </label>
                            <input
                                id="sfHeroHeadline"
                                type="text"
                                className="common-field-input"
                                placeholder={`Welcome to ${storeName || "TradeFlow Store"}`}
                                value={heroHeadline}
                                onChange={(e) => setHeroHeadline(e.target.value)}
                            />
                        </div>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfHeroSub">
                                Storefront Subtitle
                            </label>
                            <textarea
                                id="sfHeroSub"
                                rows={3}
                                className="common-field-textarea"
                                placeholder="Short welcome message describing your products and delivery speed."
                                value={heroSubheadline}
                                onChange={(e) => setHeroSubheadline(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Right: Contact & Channels */}
                    <div className="dashboard-card storefront-settings-panel">
                        <h3 className="dash-card-title" style={{ marginBottom: "16px" }}>
                            Sales Channels &amp; Contact
                        </h3>

                        <div className="common-field-group">
                            <label className="common-field-label">Active Channels</label>
                            <div className="biz-channel-chips">
                                {SELLING_CHANNELS.map((ch) => {
                                    const active = sellingChannels.includes(ch.id);
                                    return (
                                        <button
                                            key={ch.id}
                                            type="button"
                                            className={`biz-channel-chip ${active ? "active" : ""}`}
                                            onClick={() => toggleChannel(ch.id)}
                                        >
                                            <i className={`bi ${active ? "bi-check-circle-fill" : "bi-plus-circle"}`}></i>
                                            <span>{ch.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfSupportPhone">
                                Store Support Phone
                            </label>
                            <input
                                id="sfSupportPhone"
                                type="text"
                                inputMode="tel"
                                className="common-field-input"
                                placeholder="+234 801 234 5678"
                                value={supportPhone}
                                onChange={(e) => setSupportPhone(e.target.value)}
                            />
                        </div>

                        <div className="common-field-group">
                            <label className="common-field-label" htmlFor="sfAddress">
                                Business Pickup / Retail Address
                            </label>
                            <textarea
                                id="sfAddress"
                                rows={3}
                                className="common-field-textarea"
                                placeholder="Street address, city, and state shown on your storefront."
                                value={storeAddress}
                                onChange={(e) => setStoreAddress(e.target.value)}
                            />
                        </div>

                        <div className="storefront-save-row">
                            <button type="submit" className="btn-add-entity" disabled={isSavingV2}>
                                <i className="bi bi-check2-circle"></i>
                                <span>{isSavingV2 ? "Saving..." : "Save Storefront Settings"}</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            <StatusModal
                isOpen={showSavedModal}
                type="success"
                title="Storefront Updated"
                message={`Your public storefront settings were saved for ${relativeStorePath}.`}
                buttonText="Continue"
                onConfirm={() => setShowSavedModal(false)}
            />
        </>
    );
}
