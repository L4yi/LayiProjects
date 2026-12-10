import React, { useState, useEffect, useCallback } from "react";
import { Download, Search, Eye, Check, X } from "lucide-react";
import { orderApi, triggerCsvDownload } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo } from "../utils/money.js";

const ORDER_TABS = [
  { key: "", label: "All Orders" },
  { key: "awaiting_payment", label: "Awaiting Payment" },
  { key: "proof_submitted", label: "Proof Submitted" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

function statusChipClass(status) {
  if (status === "delivered" || status === "paid") return "tf-chip-success";
  if (status === "cancelled" || status === "rejected") return "tf-chip-danger";
  if (status === "proof_submitted" || status === "awaiting_payment" || status === "pending") return "tf-chip-warn";
  return "tf-chip-neutral";
}

export default function MerchantOrders() {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [search, setSearch] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orderApi.listOrders({
        status: statusTab || undefined,
        payment: paymentFilter || undefined,
        search: search || undefined,
        limit: 50,
      });
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      notify(err.message || "Failed to load orders.", "error");
    } finally {
      setLoading(false);
    }
  }, [statusTab, paymentFilter, search, notify]);

  useEffect(() => {
    const t = setTimeout(fetchOrders, 200);
    return () => clearTimeout(t);
  }, [fetchOrders]);

  const openOrder = async (orderId) => {
    setDetailLoading(true);
    try {
      const res = await orderApi.getOrder(orderId);
      setSelectedOrder(res.data);
    } catch (err) {
      notify(err.message || "Failed to load order details.", "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    setActionBusy(true);
    try {
      await orderApi.updateStatus(orderId, nextStatus);
      notify(`Order marked as ${nextStatus}.`);
      await fetchOrders();
      await openOrder(orderId);
    } catch (err) {
      notify(err.message || "Could not update order status.", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleReviewProof = async (orderId, action) => {
    setActionBusy(true);
    try {
      await orderApi.reviewProof(orderId, action, rejectReason);
      notify(action === "approve" ? "Transfer receipt approved. Order is now processing." : "Transfer receipt rejected.");
      setRejectReason("");
      await fetchOrders();
      await openOrder(orderId);
    } catch (err) {
      notify(err.message || "Proof review failed.", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await orderApi.exportCsv();
      triggerCsvDownload(blob, `tradeflow-orders-${Date.now()}.csv`);
      notify("Orders CSV exported.");
    } catch (err) {
      notify(err.message || "CSV export failed.", "error");
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Orders</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            Track checkout orders, review bank transfer proofs, and settle delivered funds.
          </p>
        </div>
        <button type="button" className="tf-btn tf-btn-secondary" onClick={handleExport}>
          <Download size={15} />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="tf-tabs">
        {ORDER_TABS.map((t) => (
          <button key={t.key} type="button" className={`tf-tab ${statusTab === t.key ? "active" : ""}`} onClick={() => setStatusTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <section className="tf-card">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <Search size={16} color="var(--tf-muted)" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
            <input
              className="tf-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search order number or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="tf-select" style={{ width: 170 }} value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
            <option value="">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        {loading ? (
          <p className="tf-label">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No orders in this view</p>
            <p className="tf-label">Orders placed on your storefront or payment links appear here automatically.</p>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="tf-label-bold">{o.order_number || o.id.slice(0, 8)}</td>
                    <td>
                      <div className="tf-label-bold">{o.customer_name || o.customer?.name || "Guest"}</div>
                      <div className="tf-label">{o.customer_email || o.customer?.email || ""}</div>
                    </td>
                    <td><span className={`tf-chip ${statusChipClass(o.status)}`}>{o.status}</span></td>
                    <td><span className={`tf-chip ${statusChipClass(o.payment_status)}`}>{o.payment_status}</span></td>
                    <td className="tf-label-bold">{formatKobo(o.total_paid_minor ?? o.subtotal_minor ?? 0, currency)}</td>
                    <td>
                      <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => openOrder(o.id)}>
                        <Eye size={14} />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Order Detail & Proof Review Modal */}
      {(selectedOrder || detailLoading) && (
        <div className="tf-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="tf-modal" style={{ maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
            {detailLoading || !selectedOrder ? (
              <p className="tf-label">Loading order details...</p>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <h2 className="tf-heading">Order {selectedOrder.order_number || selectedOrder.id.slice(0, 8)}</h2>
                    <span className="tf-label">{selectedOrder.customer?.name || selectedOrder.customer_name} ({selectedOrder.customer?.email || selectedOrder.customer_email})</span>
                  </div>
                  <button type="button" className="tf-btn tf-btn-ghost" onClick={() => setSelectedOrder(null)}>
                    <X size={18} />
                  </button>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span className={`tf-chip ${statusChipClass(selectedOrder.status)}`}>Order: {selectedOrder.status}</span>
                  <span className={`tf-chip ${statusChipClass(selectedOrder.payment_status)}`}>Payment: {selectedOrder.payment_status}</span>
                </div>

                <div className="tf-card-subtle">
                  <div className="tf-label-bold">Line Items</div>
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div key={item.id || idx} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <span>{item.product_name || item.title} x {item.quantity}</span>
                      <span className="tf-label-bold">{formatKobo((item.unit_price_minor || 0) * (item.quantity || 1), currency)}</span>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8 }}>
                    <span className="tf-label">Shipping</span>
                    <span>{formatKobo(selectedOrder.shipping_minor || 0, currency)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="tf-label">Buyer Fee</span>
                    <span>{formatKobo(selectedOrder.buyer_fee_minor || 0, currency)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="tf-body-bold">Total</span>
                    <span className="tf-body-bold">{formatKobo(selectedOrder.total_paid_minor || 0, currency)}</span>
                  </div>
                </div>

                {/* Manual Bank Transfer Proof Section */}
                {(selectedOrder.status === "proof_submitted" || (selectedOrder.proofs && selectedOrder.proofs.length > 0)) && (
                  <div className="tf-card-subtle">
                    <div className="tf-label-bold">Manual Bank Transfer Proof</div>
                    {(selectedOrder.proofs || []).map((pf, i) => (
                      <div key={pf.id || i} className="tf-label">
                        Receipt: {pf.file_url ? <a href={pf.file_url} target="_blank" rel="noreferrer">{pf.file_key || "Open Receipt"}</a> : pf.file_key || "Uploaded"} ({pf.status})
                      </div>
                    ))}
                    {selectedOrder.status === "proof_submitted" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
                        <input
                          className="tf-input"
                          placeholder="Rejection reason (optional)"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                        />
                        <div style={{ display: "flex", gap: 8 }}>
                          <button type="button" className="tf-btn tf-btn-primary" disabled={actionBusy} onClick={() => handleReviewProof(selectedOrder.id, "approve")}>
                            <Check size={15} />
                            <span>Approve Receipt</span>
                          </button>
                          <button type="button" className="tf-btn tf-btn-danger" disabled={actionBusy} onClick={() => handleReviewProof(selectedOrder.id, "reject")}>
                            Reject Receipt
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Lifecycle Actions */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                  {selectedOrder.status === "processing" && (
                    <button type="button" className="tf-btn tf-btn-primary" disabled={actionBusy} onClick={() => handleStatusChange(selectedOrder.id, "shipped")}>
                      Mark as Shipped
                    </button>
                  )}
                  {(selectedOrder.status === "processing" || selectedOrder.status === "shipped") && (
                    <button type="button" className="tf-btn tf-btn-emerald" disabled={actionBusy} onClick={() => handleStatusChange(selectedOrder.id, "delivered")}>
                      Mark Delivered & Release Funds
                    </button>
                  )}
                  {selectedOrder.status !== "delivered" && selectedOrder.status !== "cancelled" && (
                    <button type="button" className="tf-btn tf-btn-danger" disabled={actionBusy} onClick={() => handleStatusChange(selectedOrder.id, "cancelled")}>
                      Cancel Order
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
