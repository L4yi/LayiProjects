import React, { useState, useEffect, useCallback } from "react";
import { ArrowUpRight, Landmark, RefreshCw } from "lucide-react";
import { financeApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo, nairaToKobo } from "../utils/money.js";

const NG_BANKS = [
  { code: "058", name: "Guaranty Trust Bank (GTBank)" },
  { code: "044", name: "Access Bank" },
  { code: "057", name: "Zenith Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa (UBA)" },
  { code: "50515", name: "Moniepoint MFB" },
  { code: "999992", name: "OPay" },
  { code: "50211", name: "Kuda Bank" },
];

export default function MerchantFinances({ defaultView = "wallet" }) {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [view, setView] = useState(defaultView);
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawNaira, setWithdrawNaira] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  const [nubanOpen, setNubanOpen] = useState(false);
  const [nuban, setNuban] = useState("");
  const [bankCode, setBankCode] = useState("058");
  const [verifying, setVerifying] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, tRes] = await Promise.all([financeApi.getWallet(), financeApi.listTransactions()]);
      setWallet(wRes.data);
      const accounts = wRes.data?.payout_accounts || [];
      if (accounts.length > 0) {
        setSelectedAccountId((prev) => prev || accounts[0].id);
      }
      setTransactions(Array.isArray(tRes.data) ? tRes.data : []);
    } catch (err) {
      notify(err.message || "Failed to load wallet data.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVerifyNuban = async (e) => {
    e.preventDefault();
    setVerifying(true);
    try {
      const bank = NG_BANKS.find((b) => b.code === bankCode);
      await financeApi.verifyNuban({
        nuban: nuban.trim(),
        bank_code: bankCode,
        bank_name: bank?.name || bankCode,
        is_primary: true,
      });
      notify("NUBAN bank account verified and saved.");
      setNuban("");
      setNubanOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || "Could not verify NUBAN account.", "error");
    } finally {
      setVerifying(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amountMinor = nairaToKobo(withdrawNaira);
    if (amountMinor <= 0) {
      notify("Enter a valid withdrawal amount.", "error");
      return;
    }
    setWithdrawing(true);
    try {
      await financeApi.withdraw({
        amount_minor: amountMinor,
        ...(selectedAccountId ? { payout_account_id: selectedAccountId } : {}),
      });
      notify("Withdrawal submitted to your NUBAN account.");
      setWithdrawNaira("");
      setWithdrawOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || "Withdrawal failed.", "error");
    } finally {
      setWithdrawing(false);
    }
  };

  const balances = wallet?.balances || {};
  const accounts = wallet?.payout_accounts || [];
  const payouts = wallet?.recent_payouts || [];

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Wallet & Payouts</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            Double-entry merchant ledger in integer kobo with NUBAN settlements.
          </p>
        </div>

        <div className="tf-page-actions">
          <button type="button" className="tf-btn tf-btn-secondary" onClick={loadData}>
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <button type="button" className="tf-btn tf-btn-secondary" onClick={() => setNubanOpen(true)}>
            <Landmark size={15} />
            <span>Link NUBAN Bank</span>
          </button>
          <button type="button" className="tf-btn tf-btn-primary" onClick={() => setWithdrawOpen(true)}>
            <ArrowUpRight size={15} />
            <span>Withdraw Funds</span>
          </button>
        </div>
      </div>

      <section className="tf-grid-4">
        <div className="tf-card">
          <span className="tf-label">Available Balance</span>
          <span className="tf-display">{loading ? "..." : formatKobo(balances.available_minor || 0, currency)}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Pending Settlement</span>
          <span className="tf-display">{loading ? "..." : formatKobo(balances.pending_minor || 0, currency)}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Payout Hold</span>
          <span className="tf-display">{loading ? "..." : formatKobo(balances.payout_hold_minor || 0, currency)}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Lifetime Volume</span>
          <span className="tf-display">{loading ? "..." : formatKobo(balances.lifetime_earned_minor || 0, currency)}</span>
        </div>
      </section>

      <div className="tf-tabs">
        <button type="button" className={`tf-tab ${view === "wallet" ? "active" : ""}`} onClick={() => setView("wallet")}>
          Payout Accounts & Withdrawals
        </button>
        <button type="button" className={`tf-tab ${view === "transactions" ? "active" : ""}`} onClick={() => setView("transactions")}>
          Ledger Transactions ({transactions.length})
        </button>
      </div>

      {view === "wallet" ? (
        <div className="tf-grid-2">
          <section className="tf-card">
            <h2 className="tf-heading">Linked NUBAN Accounts</h2>
            {accounts.length === 0 ? (
              <div className="tf-empty">
                <p className="tf-body-bold">No payout bank account linked</p>
                <p className="tf-label">Verify a 10-digit NUBAN account to withdraw available funds.</p>
                <button type="button" className="tf-btn tf-btn-primary" onClick={() => setNubanOpen(true)}>
                  Verify Bank Account
                </button>
              </div>
            ) : (
              accounts.map((acc) => (
                <div key={acc.id} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div className="tf-label-bold">{acc.account_name}</div>
                    <div className="tf-label">{acc.bank_name || acc.bank_code} ({acc.nuban})</div>
                  </div>
                  {acc.is_primary && <span className="tf-chip tf-chip-success">Primary</span>}
                </div>
              ))
            )}
          </section>

          <section className="tf-card">
            <h2 className="tf-heading">Recent Withdrawals</h2>
            {payouts.length === 0 ? (
              <p className="tf-label">No withdrawal requests yet.</p>
            ) : (
              <div className="tf-table-wrap">
                <table className="tf-table">
                  <thead>
                    <tr>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="tf-label-bold">{formatKobo(p.amount_minor, currency)}</td>
                        <td><span className={`tf-chip ${p.status === "settled" ? "tf-chip-success" : p.status === "failed" ? "tf-chip-danger" : "tf-chip-warn"}`}>{p.status}</span></td>
                        <td className="tf-label">{p.created_at?.slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="tf-card">
          <h2 className="tf-heading">Immutable Ledger Entries</h2>
          {transactions.length === 0 ? (
            <p className="tf-label">No ledger transactions recorded yet.</p>
          ) : (
            <div className="tf-table-wrap">
              <table className="tf-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Direction</th>
                    <th>Reference</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx, idx) => (
                    <tr key={tx.id || idx}>
                      <td className="tf-label-bold">{tx.account_type || tx.account_name || "merchant_ledger"}</td>
                      <td>
                        <span className={`tf-chip ${tx.direction === "credit" ? "tf-chip-success" : "tf-chip-neutral"}`}>
                          {tx.direction}
                        </span>
                      </td>
                      <td className="tf-label">{tx.ref_type || tx.description || "entry"}</td>
                      <td className="tf-label-bold">{formatKobo(tx.amount_minor || 0, currency)}</td>
                      <td className="tf-label">{tx.created_at?.slice(0, 16)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Verify NUBAN Modal */}
      {nubanOpen && (
        <div className="tf-overlay" onClick={() => setNubanOpen(false)}>
          <form className="tf-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleVerifyNuban}>
            <h2 className="tf-heading">Verify NUBAN Bank Account</h2>
            <div className="tf-field">
              <label className="tf-label-bold">Bank</label>
              <select className="tf-select" value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
                {NG_BANKS.map((b) => (
                  <option key={b.code} value={b.code}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="tf-field">
              <label className="tf-label-bold">10-Digit NUBAN Account Number</label>
              <input className="tf-input" required pattern="\d{10}" maxLength={10} placeholder="0123456789" value={nuban} onChange={(e) => setNuban(e.target.value.replace(/\D/g, ""))} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="tf-btn tf-btn-secondary" onClick={() => setNubanOpen(false)}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={verifying}>
                {verifying ? "Verifying..." : "Verify & Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Withdraw Funds Modal */}
      {withdrawOpen && (
        <div className="tf-overlay" onClick={() => setWithdrawOpen(false)}>
          <form className="tf-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleWithdraw}>
            <h2 className="tf-heading">Withdraw Funds</h2>
            <p className="tf-label">Available balance: {formatKobo(balances.available_minor || 0, currency)}</p>
            {accounts.length > 0 && (
              <div className="tf-field">
                <label className="tf-label-bold">Destination Account</label>
                <select className="tf-select" value={selectedAccountId} onChange={(e) => setSelectedAccountId(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.account_name} ({a.nuban})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="tf-field">
              <label className="tf-label-bold">Amount (₦)</label>
              <input className="tf-input" type="number" min="100" required placeholder="5000" value={withdrawNaira} onChange={(e) => setWithdrawNaira(e.target.value)} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="tf-btn tf-btn-secondary" onClick={() => setWithdrawOpen(false)}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={withdrawing || accounts.length === 0}>
                {withdrawing ? "Submitting..." : "Confirm Withdrawal"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
