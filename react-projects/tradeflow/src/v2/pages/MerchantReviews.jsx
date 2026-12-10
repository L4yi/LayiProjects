import React, { useState, useEffect, useCallback } from "react";
import { crmApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";

export default function MerchantReviews() {
  const { notify } = useMerchant();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmApi.listReviews();
      setReviews(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      notify(err.message || "Failed to load reviews.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (id, status) => {
    try {
      await crmApi.moderateReview(id, status);
      notify(`Review ${status}.`);
      load();
    } catch (err) {
      notify(err.message || "Moderation failed.", "error");
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Product Reviews</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Approve or reject buyer ratings before they appear on your storefront.</p>
        </div>
      </div>

      <section className="tf-card">
        {loading ? (
          <p className="tf-label">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No product reviews submitted yet</p>
            <p className="tf-label">Verified buyer reviews will appear here for moderation.</p>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Rating</th>
                  <th>Review</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td className="tf-label-bold">{r.customer_name || "Buyer"}</td>
                    <td>{r.rating} / 5</td>
                    <td>{r.comment}</td>
                    <td><span className="tf-chip tf-chip-neutral">{r.moderation_status || r.status}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="tf-btn tf-btn-primary" style={{ padding: "6px 10px" }} onClick={() => moderate(r.id, "approved")}>Approve</button>
                        <button type="button" className="tf-btn tf-btn-danger" style={{ padding: "6px 10px" }} onClick={() => moderate(r.id, "rejected")}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
