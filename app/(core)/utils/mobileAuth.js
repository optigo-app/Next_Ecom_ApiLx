import { parseLoginUserDetail } from "./authSessionState";

export const AUTH_LOGOUT_EVENT = "storefront:logout";
const redirectValidationOrigin = "https://relative-url.invalid"; // URL parsing only; never fetched or used as a redirect destination.

export function loginHref(isMobileApp, returnTo = "/") {
  const target = safeAuthRedirect(returnTo) || "/";
  return `${isMobileApp ? "/login" : "/LoginOption"}?LoginRedirect=${encodeURIComponent(target)}`;
}

export function redirectToLogin({ isMobileApp, returnTo, router, location }) {
  const href = loginHref(isMobileApp, returnTo);
  // Flutter intercepts navigation to /login. Client-side Next routing would request a missing web page.
  if (isMobileApp) location.assign(href);
  else router.replace(href);
}

export function normalizeMobileToken(value) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token && !/^(null|undefined|true|false|0)$/i.test(token) && !/[\r\n\t]/.test(token) ? token : null;
}

export function readMobileToken({ urlToken, readSession, readLocal, persistent }) {
  const incoming = normalizeMobileToken(urlToken);
  if (incoming) return { token: incoming, source: "url" };
  let cached;
  try { cached = normalizeMobileToken(readSession?.()); } catch (_) {}
  if (cached) return { token: cached, source: "session" };
  if (persistent) {
    try { cached = normalizeMobileToken(readLocal?.()); } catch (_) {}
    if (cached) return { token: cached, source: "local" };
  }
  return { token: null, source: null };
}

export function safeAuthRedirect(value) {
  if (typeof value !== "string") return null;
  let target = value.trim();
  if (/^%2f/i.test(target)) {
    try { target = decodeURIComponent(target); } catch { return null; }
  }
  if (!target.startsWith("/") || target.startsWith("//") || /[\\\u0000-\u001f]/.test(target)) return null;
  // Encoded slashes/backslashes in the path must not turn a local path into a host.
  const path = target.split(/[?#]/)[0];
  let decoded = path;
  try {
    for (let i = 0; i < 4; i++) {
      decoded = decodeURIComponent(decoded);
      if (decoded.startsWith("//") || /[\\\u0000-\u001f]/.test(decoded)) return null;
      if (!decoded.includes("%")) break;
    }
    const local = new URL(target, redirectValidationOrigin);
    if (local.origin !== redirectValidationOrigin) return null;
    decoded = local.pathname;
    for (let i = 0; i < 4; i++) {
      decoded = decodeURIComponent(decoded);
      if (decoded.startsWith("//") || /[\\\u0000-\u001f]/.test(decoded)) return null;
      if (!decoded.includes("%")) break;
    }
    local.searchParams.delete("token");
    return `${local.pathname}${local.search}${local.hash}`;
  } catch { return null; }
}

export function withoutAuthToken(pathname, search = "") {
  const query = new URLSearchParams(search);
  query.delete("token");
  const serialized = query.toString();
  return `${pathname}${serialized ? `?${serialized}` : ""}`;
}

export function classifyMobileAuthResponse(response) {
  if (!response || response.transportError) return { status: "error" };
  const row = response?.Data?.rd?.[0];
  if (Number(row?.stat) === 1) {
    const detail = parseLoginUserDetail(row);
    return detail ? { status: "authenticated", detail } : { status: "error" };
  }
  return row?.stat != null && Number(row.stat) === 0 ? { status: "rejected" } : { status: "error" };
}

export function withAuthTimeout(promise, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Session verification timed out")), timeoutMs);
    timer.unref?.();
    Promise.resolve(promise).then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}
