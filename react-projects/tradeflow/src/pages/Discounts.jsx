import { useState, useEffect, useMemo } from "react";
import { PageHeader, TableCard, MetricCard, StatusModal } from "../components/common";
import {
    DISCOUNTS_UPDATE_EVENT,
    getDiscountCodes,
    saveDiscountCode,
    toggleDiscountStatus,
    deleteDiscountCode,
    isPromoExpired,
    formatDiscountBadge,
    normalizePromoCode,
} from "../utils/discounts";
import { hasV2Session } from "../v2/api/v2Client";
import { marketingApi } from "../v2/services/index";
import { mapV2DiscountToUi, mapUiDiscountToV2 } from "../utils/v2Adapters";

const EMPTY_FORM = {
    id: "",
    code: "",
    title: "",
    type: "percentage",
    value: "10",
    minSubtotal: "0",
    maxUses: "",
    expiresAt: "",
    isActive: true,
};

function generateRandomCode() {
    const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    return `TF-${suffix || "SAVE"}`;
}

export default function Discounts() {
    const [discounts, setDiscounts] = useState(() => (hasV2Session() ? [] : getDiscountCodes()));
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [editorOpen, setEditorOpen] = useState(false);
    const [formState, setFormState] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [copiedId, setCopiedId] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [statusModal, setStatusModal] = useState({ open: false, title: "", message: "" });

    useEffect(() => {
        if (hasV2Session()) {
            marketingApi
                .listDiscounts()
                .then((res) => {
                    if (Array.isArray(res?.data)) {
                        setDiscounts(res.data.map(mapV2DiscountToUi));
                    }
                })
                .catch(() => {
                    setDiscounts(getDiscountCodes());
                });
            return undefined;
        }
        const handleSync = () => setDiscounts(getDiscountCodes());
        window.addEventListener(DISCOUNTS_UPDATE_EVENT, handleSync);
        window.addEventListener("storage", handleSync);
        return () => {
            window.removeEventListener(DISCOUNTS_UPDATE_EVENT, handleSync);
            window.removeEventListener("storage", handleSync);
        };
    }, []);

    const getPromoStatus = (promo) => {
        if (isPromoExpired(promo)) return "EXPIRED";
        return promo.isActive !== false ? "ACTIVE" : "PAUSED";
    };

    const filteredDiscounts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return discounts.filter((item) => {
            const st = getPromoStatus(item);
            if (statusFilter && st !== statusFilter) return false;
            if (!q) return true;
            return (
                String(item.code || "").toLowerCase().includes(q) ||
                String(item.title || "").toLowerCase().includes(q)
            );
        });
    }, [discounts, searchQuery, statusFilter]);

    const activeCount = discounts.filter((d) => getPromoStatus(d) === "ACTIVE").length;
    const totalRedemptions = discounts.reduce((sum, d) => sum + Number(d.usedCount || 0), 0);

    const handleOpenCreate = () => {
        setFormState({ ...EMPTY_FORM, code: generateRandomCode() });
        setFormError("");
        setEditorOpen(true);
    };

    const handleOpenEdit = (promo) => {
        setFormState({
            id: promo.id,
            code: promo.code,
            title: promo.title || "",
            type: promo.type === "fixed" ? "fixed" : "percentage",
            value: String(promo.value ?? ""),
            minSubtotal: String(promo.minSubtotal ?? "0"),
            maxUses: promo.maxUses === null || promo.maxUses === undefined ? "" : String(promo.maxUses),
            expiresAt: promo.expiresAt || "",
            isActive: promo.isActive !== false,
        });
        setFormError("");
        setEditorOpen(true);
    };

    const handleSaveSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        if (hasV2Session()) {
            try {
                const normalized = normalizePromoCode(formState.code);
                if (!normalized) {
                    setFormError("Promo code is required (letters/numbers only).");
                    return;
                }
                const payload = mapUiDiscountToV2({ ...formState, code: normalized });
                const res = formState.id
                    ? await marketingApi.updateDiscount(formState.id, payload)
                    : await marketingApi.createDiscount(payload);
                const listRes = await marketingApi.listDiscounts();
                if (Array.isArray(listRes?.data)) {
                    setDiscounts(listRes.data.map(mapV2DiscountToUi));
                }
                const savedItem = res?.data ? mapV2DiscountToUi(res.data) : { code: normalized, ...formState };
                setEditorOpen(false);
                setStatusModal({
                    open: true,
                    title: formState.id ? "Promo Code Updated" : "Promo Code Created",
                    message: `${savedItem.code} (${formatDiscountBadge(savedItem)}) synced with your store.`,
                });
                return;
            } catch (err) {
                setFormError(err?.message || "Unable to save promo code.");
                return;
            }
        }

        const result = saveDiscountCode({
            ...formState,
            code: normalizePromoCode(formState.code),
        });

        if (!result.success) {
            setFormError(result.message || "Unable to save promo code.");
            return;
        }

        setDiscounts(result.list);
        setEditorOpen(false);
        setStatusModal({
            open: true,
            title: formState.id ? "Promo Code Updated" : "Promo Code Created",
            message: `${result.data.code} (${formatDiscountBadge(result.data)}) is ready for storefront checkout.`,
        });
    };

    const handleCopyCode = async (promo) => {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(promo.code);
            }
        } catch {
            // Clipboard fallback ignored cleanly
        }
        setCopiedId(promo.id);
        setTimeout(() => setCopiedId(""), 2000);
    };

    const handleToggleActive = async (promo) => {
        if (hasV2Session()) {
            try {
                await marketingApi.updateDiscount(promo.id, { is_active: !(promo.isActive !== false) });
                const listRes = await marketingApi.listDiscounts();
                if (Array.isArray(listRes?.data)) {
                    setDiscounts(listRes.data.map(mapV2DiscountToUi));
                }
            } catch {
                // Keep UI steady if update fails
            }
            return;
        }
        const next = toggleDiscountStatus(promo.id);
        setDiscounts(next);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        if (hasV2Session()) {
            try {
                await marketingApi.deleteDiscount(deleteTarget.id);
                const listRes = await marketingApi.listDiscounts();
                if (Array.isArray(listRes?.data)) {
                    setDiscounts(listRes.data.map(mapV2DiscountToUi));
                }
            } catch {
                // Keep dialog cleanup consistent
            }
            setDeleteTarget(null);
            return;
        }
        const next = deleteDiscountCode(deleteTarget.id);
        setDiscounts(next);
        setDeleteTarget(null);
    };

    return (
        <>
            <div className="dashboard-body">
                <PageHeader
                    badgeIcon="bi bi-ticket-perforated"
                    badgeTitle="Discounts"
                    breadcrumb="Promotions -> Manage storefront promo codes and minimum order rules."
                    title="Promo Codes & Discounts"
                    countSubtitle={`${filteredDiscounts.length} promo ${filteredDiscounts.length === 1 ? "code" : "codes"} configured`}
                    actions={
                        <>
                            <div className="filter-select-wrap table-filter-search-wrap">
                                <i className="bi bi-search table-filter-search-icon"></i>
                                <input
                                    type="text"
                                    className="table-filter-search-input"
                                    placeholder="Search promo code..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        className="table-filter-clear-btn"
                                        title="Clear search"
                                    >
                                        <i className="bi bi-x-circle-fill"></i>
                                    </button>
                                )}
                            </div>

                            <div className="filter-select-wrap">
                                <i className="bi bi-funnel"></i>
                                <select
                                    className="filter-dropdown-select"
                                    title="Filter by Status"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <option value="">All Status</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="PAUSED">Paused</option>
                                    <option value="EXPIRED">Expired</option>
                                </select>
                            </div>

                            <button
                                type="button"
                                className="btn-add-entity"
                                onClick={handleOpenCreate}
                            >
                                <i className="bi bi-plus-lg"></i> Create Promo Code
                            </button>
                        </>
                    }
                />

                {/* KPI Overview */}
                <div className="metric-cards-grid">
                    <MetricCard
                        title="Total Promo Codes"
                        timeSubtitle="Store Promotions"
                        statNumber={String(discounts.length)}
                        statTag="Codes"
                        trend="Configured"
                        trendUp={true}
                        compareText="Promo Engine"
                        compareVal="Ready"
                    />
                    <MetricCard
                        title="Active Vouchers"
                        timeSubtitle="Currently Redeemable"
                        statNumber={String(activeCount)}
                        statTag="Active"
                        trend="Live"
                        trendUp={true}
                        compareText="Checkout Status"
                        compareVal="Enabled"
                    />
                    <MetricCard
                        title="Total Redemptions"
                        timeSubtitle="Applied Checkouts"
                        statNumber={String(totalRedemptions)}
                        statTag="Uses"
                        trend="Tracked"
                        trendUp={true}
                        compareText="Store Usage"
                        compareVal="Live"
                    />
                </div>

                {/* Create / Edit Promo Form Card */}
                {editorOpen && (
                    <form onSubmit={handleSaveSubmit} className="dashboard-card discounts-editor-card">
                        <div className="discounts-editor-header">
                            <div>
                                <h3 className="dash-card-title">
                                    {formState.id ? `Edit Promo Code: ${formState.code}` : "Create New Promo Code"}
                                </h3>
                                <p className="discounts-editor-sub">
                                    Customers can apply active codes directly inside Shopping Cart &amp; Checkout.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="card-outline-btn"
                                onClick={() => setEditorOpen(false)}
                            >
                                Close
                            </button>
                        </div>

                        {formError && (
                            <div className="discounts-error-banner" role="alert">
                                <i className="bi bi-exclamation-circle-fill"></i>
                                <span>{formError}</span>
                            </div>
                        )}

                        <div className="discounts-form-grid">
                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoCodeInput">
                                    Promo Code
                                </label>
                                <div className="discounts-code-input-row">
                                    <input
                                        id="promoCodeInput"
                                        type="text"
                                        className="common-field-input"
                                        placeholder="e.g. WELCOME5"
                                        value={formState.code}
                                        onChange={(e) =>
                                            setFormState((prev) => ({
                                                ...prev,
                                                code: normalizePromoCode(e.target.value),
                                            }))
                                        }
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="card-outline-btn"
                                        onClick={() =>
                                            setFormState((prev) => ({ ...prev, code: generateRandomCode() }))
                                        }
                                    >
                                        Generate
                                    </button>
                                </div>
                            </div>

                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoTitleInput">
                                    Campaign Label
                                </label>
                                <input
                                    id="promoTitleInput"
                                    type="text"
                                    className="common-field-input"
                                    placeholder="e.g. Weekend Flash Discount"
                                    value={formState.title}
                                    onChange={(e) =>
                                        setFormState((prev) => ({ ...prev, title: e.target.value }))
                                    }
                                />
                            </div>

                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoTypeSelect">
                                    Discount Type
                                </label>
                                <select
                                    id="promoTypeSelect"
                                    className="common-field-input"
                                    value={formState.type}
                                    onChange={(e) =>
                                        setFormState((prev) => ({ ...prev, type: e.target.value }))
                                    }
                                >
                                    <option value="percentage">Percentage (%)</option>
                                    <option value="fixed">Fixed Amount (₦)</option>
                                </select>
                            </div>

                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoValueInput">
                                    {formState.type === "fixed" ? "Discount Amount (₦)" : "Percentage Value (%)"}
                                </label>
                                <input
                                    id="promoValueInput"
                                    type="number"
                                    min="1"
                                    max={formState.type === "percentage" ? "90" : undefined}
                                    className="common-field-input"
                                    value={formState.value}
                                    onChange={(e) =>
                                        setFormState((prev) => ({ ...prev, value: e.target.value }))
                                    }
                                    required
                                />
                            </div>

                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoMinSpendInput">
                                    Minimum Order Amount (₦)
                                </label>
                                <input
                                    id="promoMinSpendInput"
                                    type="number"
                                    min="0"
                                    className="common-field-input"
                                    value={formState.minSubtotal}
                                    onChange={(e) =>
                                        setFormState((prev) => ({ ...prev, minSubtotal: e.target.value }))
                                    }
                                />
                            </div>

                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoMaxUsesInput">
                                    Usage Limit (Optional)
                                </label>
                                <input
                                    id="promoMaxUsesInput"
                                    type="number"
                                    min="1"
                                    className="common-field-input"
                                    placeholder="Unlimited"
                                    value={formState.maxUses}
                                    onChange={(e) =>
                                        setFormState((prev) => ({ ...prev, maxUses: e.target.value }))
                                    }
                                />
                            </div>

                            <div className="common-field-group">
                                <label className="common-field-label" htmlFor="promoExpiryInput">
                                    Expiry Date (Optional)
                                </label>
                                <input
                                    id="promoExpiryInput"
                                    type="date"
                                    className="common-field-input"
                                    value={formState.expiresAt}
                                    onChange={(e) =>
                                        setFormState((prev) => ({ ...prev, expiresAt: e.target.value }))
                                    }
                                />
                            </div>

                            <div className="common-field-group discounts-active-toggle-wrap">
                                <label className="common-field-label" htmlFor="promoActiveToggle">
                                    Checkout Availability
                                </label>
                                <label className="discounts-checkbox-row" htmlFor="promoActiveToggle">
                                    <input
                                        id="promoActiveToggle"
                                        type="checkbox"
                                        checked={formState.isActive}
                                        onChange={(e) =>
                                            setFormState((prev) => ({ ...prev, isActive: e.target.checked }))
                                        }
                                    />
                                    <span>Enable promo code immediately for customers</span>
                                </label>
                            </div>
                        </div>

                        <div className="storefront-save-row">
                            <button type="submit" className="btn-add-entity">
                                <i className="bi bi-check2-circle"></i>{" "}
                                {formState.id ? "Save Changes" : "Save Promo Code"}
                            </button>
                        </div>
                    </form>
                )}

                <TableCard
                    title="Configured Promo Codes"
                    subtitle="Manage active vouchers, minimum spend thresholds, and usage counts"
                    isEmpty={filteredDiscounts.length === 0}
                    emptyIcon="bi-ticket-perforated"
                    emptyMessage="No promo codes match your filter. Click Create Promo Code to add one."
                >
                    <table className="solara-data-table">
                        <thead>
                            <tr>
                                <th>Promo Code</th>
                                <th>Discount</th>
                                <th>Min. Order</th>
                                <th>Redemptions</th>
                                <th>Expiry</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDiscounts.map((promo) => {
                                const statusLabel = getPromoStatus(promo);
                                const statusClass =
                                    statusLabel === "ACTIVE"
                                        ? "completed"
                                        : statusLabel === "PAUSED"
                                        ? "processing"
                                        : "refunded";
                                return (
                                    <tr key={promo.id}>
                                        <td>
                                            <div className="discounts-code-cell">
                                                <strong className="discounts-code-badge">{promo.code}</strong>
                                                <span className="discounts-code-title">{promo.title}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <strong>{formatDiscountBadge(promo)}</strong>
                                        </td>
                                        <td>
                                            {Number(promo.minSubtotal) > 0
                                                ? `₦ ${Number(promo.minSubtotal).toLocaleString()}`
                                                : "None"}
                                        </td>
                                        <td>
                                            {Number(promo.usedCount || 0)}
                                            {promo.maxUses ? ` / ${promo.maxUses}` : " / ∞"}
                                        </td>
                                        <td>{promo.expiresAt || "No expiry"}</td>
                                        <td>
                                            <span className={`status-badge-pill ${statusClass}`}>
                                                {statusLabel}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="action-btn-group">
                                                <button
                                                    type="button"
                                                    className="btn-edit"
                                                    onClick={() => handleCopyCode(promo)}
                                                >
                                                    {copiedId === promo.id ? "Copied" : "Copy"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-edit"
                                                    onClick={() => handleToggleActive(promo)}
                                                >
                                                    {promo.isActive !== false ? "Pause" : "Activate"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-edit"
                                                    onClick={() => handleOpenEdit(promo)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-edit btn-table-action-delete"
                                                    onClick={() => setDeleteTarget(promo)}
                                                    title="Delete Promo Code"
                                                >
                                                    <i className="bi bi-trash"></i>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </TableCard>
            </div>

            <StatusModal
                isOpen={statusModal.open}
                onClose={() => setStatusModal({ open: false, title: "", message: "" })}
                type="success"
                title={statusModal.title}
                message={statusModal.message}
            />

            <StatusModal
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                type="delete"
                title="Delete Promo Code?"
                message={
                    deleteTarget
                        ? `Remove "${deleteTarget.code}" from checkout? Shoppers will no longer be able to redeem it.`
                        : ""
                }
                showCancel={true}
                confirmButtonText="Delete Code"
                confirmVariant="danger"
                onConfirm={confirmDelete}
            />
        </>
    );
}
