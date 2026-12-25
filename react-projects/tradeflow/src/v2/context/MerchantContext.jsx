import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import v2Client, {
  unwrapV2,
  getV2Token,
  getActiveStoreId,
  setV2Session,
  setActiveStoreId,
  clearV2Session,
} from "../api/v2Client.js";

const MerchantContext = createContext(null);

export function MerchantProvider({ children }) {
  const [bootstrap, setBootstrap] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getV2Token()));
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("tf_v2_theme") === "dark";
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    window.localStorage?.setItem("tf_v2_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const notify = useCallback((message, type = "success") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const loadBootstrap = useCallback(async (overrideStoreId) => {
    const token = getV2Token();
    if (!token) {
      setBootstrap(null);
      setLoading(false);
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const targetStoreId = overrideStoreId || getActiveStoreId();
      const res = await unwrapV2(v2Client.get("/v1/merchant/bootstrap", { storeId: targetStoreId }));
      const data = res.data;
      if (data?.active_store?.id) {
        setActiveStoreId(data.active_store.id);
      }
      setBootstrap(data);
      return data;
    } catch (err) {
      setError(err.message || "Failed to load merchant workspace.");
      if (err.status === 401) {
        setBootstrap(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getV2Token()) {
      loadBootstrap();
    }
    const onUnauth = () => {
      setBootstrap(null);
      setLoading(false);
    };
    const onSessionSync = () => {
      if (getV2Token()) {
        loadBootstrap();
      } else {
        setBootstrap(null);
        setLoading(false);
      }
    };
    window.addEventListener("tf_v2_unauthorized", onUnauth);
    window.addEventListener("tradeflow_session_update", onSessionSync);
    return () => {
      window.removeEventListener("tf_v2_unauthorized", onUnauth);
      window.removeEventListener("tradeflow_session_update", onSessionSync);
    };
  }, [loadBootstrap]);

  const completeAuth = useCallback(
    async ({ token, user, store }) => {
      setV2Session({ token, storeId: store?.id, user });
      return loadBootstrap(store?.id);
    },
    [loadBootstrap]
  );

  const switchStore = useCallback(
    async (storeId) => {
      setActiveStoreId(storeId);
      const data = await loadBootstrap(storeId);
      if (data?.active_store?.name) {
        notify(`Switched to ${data.active_store.name}`);
      }
    },
    [loadBootstrap, notify]
  );

  const logout = useCallback(() => {
    clearV2Session();
    setBootstrap(null);
  }, []);

  const hasFeature = useCallback(
    (featureKey) => Boolean(bootstrap?.entitlements?.features?.[featureKey]),
    [bootstrap]
  );

  const getLimit = useCallback(
    (limitKey, fallback = 0) => bootstrap?.entitlements?.limits?.[limitKey] ?? fallback,
    [bootstrap]
  );

  const value = useMemo(
    () => ({
      bootstrap,
      user: bootstrap?.user || null,
      activeStore: bootstrap?.active_store || null,
      stores: bootstrap?.stores || [],
      onboarding: bootstrap?.onboarding || null,
      entitlements: bootstrap?.entitlements || null,
      quickActions: bootstrap?.quick_actions || [],
      notifications: bootstrap?.notifications || { unread_count: 0, recent: [] },
      loading,
      error,
      isAuthenticated: Boolean(getV2Token() && bootstrap?.active_store),
      darkMode,
      setDarkMode,
      refreshBootstrap: loadBootstrap,
      completeAuth,
      switchStore,
      logout,
      hasFeature,
      getLimit,
      notify,
    }),
    [
      bootstrap,
      loading,
      error,
      darkMode,
      loadBootstrap,
      completeAuth,
      switchStore,
      logout,
      hasFeature,
      getLimit,
      notify,
    ]
  );

  return (
    <MerchantContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="tf-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`tf-toast ${t.type === "error" ? "is-error" : ""}`}>
              {t.message}
            </div>
          ))}
        </div>
      )}
    </MerchantContext.Provider>
  );
}

export function useMerchant() {
  const ctx = useContext(MerchantContext);
  if (!ctx) {
    throw new Error("useMerchant must be used inside MerchantProvider");
  }
  return ctx;
}
