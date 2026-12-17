import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
    getBusinessStoreMeta,
    isLaunchChecklistDismissed,
    setLaunchChecklistDismissed,
    markStorefrontPreviewed,
    getStoreLaunchChecklist,
} from "../utils/businessSetup";

export default function StoreLaunchChecklist({ categoryCount = 0, productCount = 0, user = null }) {
    const [storeMeta, setStoreMeta] = useState(() => getBusinessStoreMeta());
    const hasInitialCatalog = Number(categoryCount) > 0 && Number(productCount) > 0;
    const [dismissed, setDismissed] = useState(() => isLaunchChecklistDismissed() || hasInitialCatalog);
    const [manualOverride, setManualOverride] = useState(false);

    useEffect(() => {
        const handleMetaUpdate = () => {
            setStoreMeta(getBusinessStoreMeta());
        };
        window.addEventListener("tradeflow_business_meta_update", handleMetaUpdate);
        return () => window.removeEventListener("tradeflow_business_meta_update", handleMetaUpdate);
    }, []);

    const isEffectivelyCollapsed = manualOverride ? dismissed : (dismissed || hasInitialCatalog);

    const checklist = getStoreLaunchChecklist({
        categoryCount,
        productCount,
        user,
        storeMeta,
    });

    const handleToggleDismiss = (nextDismissed) => {
        setManualOverride(true);
        setDismissed(nextDismissed);
        setLaunchChecklistDismissed(nextDismissed);
    };

    if (isEffectivelyCollapsed) {
        return (
            <div className="checklist-collapsed-bar">
                <span className="checklist-collapsed-meta">
                    <strong>{storeMeta?.storeName || user?.storeName || "TradeFlow Store"}</strong>
                    {" · "}Setup progress: {checklist.completedCount} of {checklist.totalCount} complete
                </span>
                <button
                    type="button"
                    className="checklist-reopen-btn"
                    onClick={() => handleToggleDismiss(false)}
                >
                    <i className="bi bi-list-check"></i> Open Setup Guide
                </button>
            </div>
        );
    }

    return (
        <section className="dashboard-card store-launch-checklist" aria-label="Store launch checklist">
            <div className="checklist-header">
                <div className="checklist-title-group">
                    <div className="checklist-store-line">
                        <h3 className="dash-card-title">
                            {storeMeta?.storeName || user?.storeName || "Store Setup Guide"}
                        </h3>
                        <span className="checklist-progress-pill">
                            {checklist.completedCount} / {checklist.totalCount} completed
                        </span>
                    </div>
                    <p className="checklist-subtitle">
                        Complete these essentials to prepare your catalog and storefront for live customer orders.
                    </p>
                </div>

                <div className="checklist-header-actions">
                    <Link
                        to={storeMeta?.storeSlug ? `/s/${storeMeta.storeSlug}` : "/customer/dashboard"}
                        className="checklist-storefront-link"
                        onClick={() => markStorefrontPreviewed()}
                    >
                        <i className="bi bi-shop"></i>
                        <span>View Storefront</span>
                    </Link>
                    <button
                        type="button"
                        className="checklist-dismiss-btn"
                        onClick={() => handleToggleDismiss(true)}
                        title="Hide setup guide"
                    >
                        Hide
                    </button>
                </div>
            </div>

            <div className="checklist-rows">
                {checklist.steps.map((item) => (
                    <div
                        key={item.id}
                        className={`checklist-row ${item.completed ? "checklist-row-done" : ""}`}
                    >
                        <div className="checklist-row-left">
                            <span className={`checklist-check-indicator ${item.completed ? "done" : ""}`} aria-hidden="true">
                                <i className={`bi ${item.completed ? "bi-check-lg" : "bi-circle"}`}></i>
                            </span>
                            <div className="checklist-row-copy">
                                <div className="checklist-row-title">{item.title}</div>
                                <div className="checklist-row-desc">{item.description}</div>
                            </div>
                        </div>

                        <Link
                            to={item.to}
                            className={`checklist-row-cta ${item.completed ? "done" : ""}`}
                            onClick={() => {
                                if (item.isStorefrontPreview) {
                                    markStorefrontPreviewed();
                                }
                            }}
                        >
                            <span>{item.actionLabel}</span>
                            <i className="bi bi-arrow-right"></i>
                        </Link>
                    </div>
                ))}
            </div>
        </section>
    );
}
