import axios from "axios";

const DEFAULT_V2_BASE_URL = "https://tradeflow.niitwebdev.com.ng/tradeflow-api/v2";

const envV2Base =
  typeof import.meta !== "undefined" && typeof import.meta.env !== "undefined"
    ? import.meta.env?.VITE_V2_API_BASE_URL
    : globalThis?.process?.env?.VITE_V2_API_BASE_URL;
const isViteDevBrowser =
  typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV) && typeof window !== "undefined";
const pointsAtProdV2 = !envV2Base || envV2Base.startsWith(DEFAULT_V2_BASE_URL);
const rawBaseUrl = isViteDevBrowser && pointsAtProdV2
  ? "/tradeflow-api/v2"
  : (envV2Base || DEFAULT_V2_BASE_URL);

export const V2_API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

const TOKEN_KEY = "tf_v2_jwt";
const STORE_ID_KEY = "tf_v2_active_store_id";
const USER_KEY = "tf_v2_user";

function getStorage() {
  if (typeof window === "undefined" || !window.localStorage) return null;
  return window.localStorage;
}

export function getV2Token() {
  return getStorage()?.getItem(TOKEN_KEY) || null;
}

export function getActiveStoreId() {
  return getStorage()?.getItem(STORE_ID_KEY) || null;
}

export function hasV2Session() {
  return Boolean(getV2Token() && getActiveStoreId());
}

export function getCachedV2User() {
  try {
    const raw = getStorage()?.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setV2Session({ token, storeId, user }) {
  const storage = getStorage();
  if (!storage) return;
  if (token) storage.setItem(TOKEN_KEY, token);
  if (storeId) storage.setItem(STORE_ID_KEY, storeId);
  if (user) storage.setItem(USER_KEY, JSON.stringify(user));
}

export function setActiveStoreId(storeId) {
  const storage = getStorage();
  if (!storage) return;
  if (storeId) storage.setItem(STORE_ID_KEY, storeId);
  else storage.removeItem(STORE_ID_KEY);
}

export function clearV2Session() {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(TOKEN_KEY);
  storage.removeItem(STORE_ID_KEY);
  storage.removeItem(USER_KEY);
}

export function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tf_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

const v2Client = axios.create({
  baseURL: V2_API_BASE_URL,
  timeout: 20000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

v2Client.interceptors.request.use((config) => {
  const headers = config.headers || {};
  if (!config.skipAuth) {
    const token = getV2Token();
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
    const storeId = config.storeId || getActiveStoreId();
    if (storeId && !headers["X-Store-Id"]) {
      headers["X-Store-Id"] = storeId;
    }
  }
  if (config.idempotent && !headers["Idempotency-Key"]) {
    headers["Idempotency-Key"] = generateIdempotencyKey();
  }
  config.headers = headers;
  return config;
});

v2Client.interceptors.response.use(
  (response) => response,
  (error) => {
    const payload = error?.response?.data;
    const status = error?.response?.status || 0;
    const normalized = new Error(payload?.message || error?.message || "Request failed.");
    normalized.status = status;
    normalized.errorCode = payload?.error_code || (status === 401 ? "UNAUTHORIZED" : "REQUEST_FAILED");
    normalized.data = payload?.data ?? null;
    if (status === 401 && !error?.config?.skipAuth) {
      clearV2Session();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tf_v2_unauthorized"));
      }
    }
    return Promise.reject(normalized);
  }
);

export async function unwrapV2(promise) {
  const res = await promise;
  const body = res?.data;
  if (body && typeof body === "object" && "success" in body) {
    if (!body.success) {
      const err = new Error(body.message || "Operation failed.");
      err.errorCode = body.error_code || "API_ERROR";
      err.data = body.data ?? null;
      throw err;
    }
    return body;
  }
  return { success: true, message: "OK", data: body };
}

export default v2Client;
