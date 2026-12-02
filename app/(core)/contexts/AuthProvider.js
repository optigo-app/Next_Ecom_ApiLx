"use client";
import { AUTH_COOKIE_OPTIONS, SESSION_BASED_LOGIN, purgePersistentAuthStorage } from "@/app/(core)/utils/authConfig";
import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { LoginWithEmailAPI } from "../utils/API/Auth/LoginWithEmailAPI";
import { useStore } from "./StoreProvider";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Cookies from "js-cookie";
import { WebLoginWithMobileToken } from "../utils/API/Auth/WebLoginWithMobileToken";
import { getSession, setSession, removeSession } from "../utils/FetchSessionData";
import { syncUserDetailToCookies } from "../utils/product/pricingPolicy";
import { getAuthSessionState, parseLoginUserDetail } from "../utils/authSessionState";
import { AUTH_LOGOUT_EVENT, normalizeMobileToken, readMobileToken, safeAuthRedirect, withoutAuthToken, classifyMobileAuthResponse, withAuthTimeout, loginHref, redirectToLogin } from "../utils/mobileAuth";

const MOBILE_APP_REDIRECT_PATH = "/";

const restrictedPaths = [
  "/login",
  "/LoginOption",
  "/ContinueWithEmail",
  "/ContinueWithMobile",
  "/LoginWithEmailCode",
  "/LoginWithMobileCode",
  "/forgotPass",
  "/ForgotPass",
  "/forgotpass",
  "/forgetPass",
  "/forgetpass",
  "/ForgetPass",
  "/forgotPassword",
  "/forgotpassword",
  "/ForgotPassword",
  "/LoginWithEmail",
  "/register",
];

const publicPages = [
  "/",
  "/LoginOption",
  "/forgotPass",
  "/forgotpass",
  "/forgetPass",
  "/forgetpass",
  "/forgotPassword",
  "/privacyPolicy",
  "/aboutUs",
  "/career",
  "/contactUs",
  "/appointment",
  "/bespoke-jewelry",
  "/refund-policy",
  "/shipping-policy",
  "/terms-and-conditions",
  "/debug-internal-config-manager-v2",
  "push",
  "/cache",
  "cache",
  "contactus",
  "aboutus",
  "privacypolicy",
  "servicepolicy",
  "expertadvice",
  "bespoke-jewelry",
  "appointment",
  "terms-and-conditions",
  "searchbystock",
  "funfact",
  "termspolicy",
  "natural-diamond",
  "/account-delete",
  "/copyright",
  "/customization",
  "/ourStory",
  "/privacy-policy",
  "/support",
  "/why-quality-matters",
  "/blogs",
  "/blogs/:id",
  "/customer-service",
  "/faq",
  "/push", 
  ...restrictedPaths
];

const protectedPages = ["/account", "/delivery", "/payment", "/confirmation", "/accountdwsr", "account", "delivery", "payment", "confirmation", "/asset-management", "asset-management",];

const AuthContext = createContext(null);
export function AuthProvider({ children, storeInit, theme }) {
  const { islogin, setislogin, setLoginUserDetail } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = normalizeMobileToken(searchParams.get("token"));
  const pathname = usePathname();
  const loginRedirect = searchParams.get("LoginRedirect") || searchParams.get("loginRedirect") || searchParams.get("search");
  const redirectEmailUrl = safeAuthRedirect(loginRedirect);
  const [localData, setLocalData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const isMobileApp = theme === "fgstore.mapp" || storeInit?.domain === 'elior.optigoapps.com' || storeInit?.domain === "shreediamond.optigoapps.com" || storeInit?.domain === "nxt14.optigoapps.com" || storeInit?.domain === "nxtmobileapp.web" || storeInit?.domain === "fgstore.mapp";

  const hasInitializedAuth = useRef(false);
  const prevTokenRef = useRef(token);
  const mobilePendingRef = useRef(false);
  const mobileRequestRef = useRef(null);
  const generationRef = useRef(0);
  const mountedRef = useRef(false);
  const authErrorRef = useRef(null);
  const locationRef = useRef(null);
  locationRef.current = { pathname, search: searchParams.toString(), token, returnTo: redirectEmailUrl };

  useEffect(() => {
    mountedRef.current = true;
    if (isMobileApp) hasInitializedAuth.current = false;
    const cancelAuth = () => {
      generationRef.current += 1;
      mobilePendingRef.current = false;
      mobileRequestRef.current = null;
      hasInitializedAuth.current = true;
      authErrorRef.current = null;
      setAuthError(null);
      setIsLoading(false);
      setislogin(false);
      setLoginUserDetail(null);
    };
    if (isMobileApp) window.addEventListener?.(AUTH_LOGOUT_EVENT, cancelAuth);
    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      if (mobilePendingRef.current) hasInitializedAuth.current = false;
      mobilePendingRef.current = false;
      if (isMobileApp) window.removeEventListener?.(AUTH_LOGOUT_EVENT, cancelAuth);
    };
  }, [isMobileApp, setislogin, setLoginUserDetail]);

  useEffect(() => {
    purgePersistentAuthStorage();
    if (token && token !== prevTokenRef.current) {
      hasInitializedAuth.current = false;
      prevTokenRef.current = token;
    }

    if (hasInitializedAuth.current) {
      console.log(hasInitializedAuth, "hasInitializedAuth");
      setLocalData(storeInit);
      return;
    }

    authErrorRef.current = null;
    setAuthError(null);

    if (token && !isMobileApp) {
      setSession("token", token);
      if (!SESSION_BASED_LOGIN) localStorage.setItem("token", token);
    }
    const existingLoginUser = Cookies.get("LoginUser");
    const existingDetail = parseLoginUserDetail(getSession("loginUserDetail"));
    const savedAuth = getAuthSessionState({ loginFlag: existingLoginUser, userDetail: existingDetail, loginToken: Cookies.get("userLoginCookie") });
    // In session-based mode a new tab only has the compact cookie copy of the user detail (no userid /
    // currency etc.), so it is re-verified with the login token instead of being trusted as-is.
    const hasFullDetail = !SESSION_BASED_LOGIN || existingDetail?.userid != null;
    if (savedAuth.isLoggedIn && existingDetail && hasFullDetail && !token) {
      const pkgId = existingDetail?.PackageId ?? existingDetail?.packageId ?? existingDetail?.PackageID;
      if (pkgId != null && pkgId !== "" && String(pkgId) !== "undefined" && String(pkgId) !== "null") {
        Cookies.set("userPackageId", String(pkgId), AUTH_COOKIE_OPTIONS);
      }
      syncUserDetailToCookies(existingDetail, storeInit);
      setislogin(true);
      setLoginUserDetail(existingDetail);
      setIsLoading(false);
      hasInitializedAuth.current = true;
      setLocalData(storeInit);
      return;
    }

    const cookieValue = Cookies.get("userLoginCookie");

    if (isMobileApp) {
      hasInitializedAuth.current = true;
      const candidate = readMobileToken({ urlToken: token, readSession: () => getSession("token"), readLocal: () => localStorage.getItem("token"), persistent: !SESSION_BASED_LOGIN });
      const explicitlyLoggedOut = existingLoginUser === false || existingLoginUser === "false";
      const mobileToken = !explicitlyLoggedOut || candidate.source === "url" ? candidate.token : null;
      const source = candidate.source;
      const cookieToken = explicitlyLoggedOut ? null : normalizeMobileToken(cookieValue);
      authErrorRef.current = null;
      setAuthError(null);
      const resetMobileAuth = () => {
        removeSession("LoginUser");
        removeSession("loginUserDetail");
        removeSession("token");
        try { localStorage.removeItem("token"); } catch (_) {}
        setislogin(false);
        setLoginUserDetail(null);
      };
      if (!mobileToken && !cookieToken) {
        if (savedAuth.isLoggedIn) {
          setislogin(true);
          setLoginUserDetail(savedAuth.loginUserDetail);
        } else {
          resetMobileAuth();
        }
        setIsLoading(false);
      } else {
        const generation = ++generationRef.current;
        const isCurrent = () => mountedRef.current && generationRef.current === generation;
        mobilePendingRef.current = true;
        setIsLoading(true);
        const key = `${mobileToken ? "native" : "cookie"}:${mobileToken || cookieToken}`;
        if (mobileRequestRef.current?.key !== key) {
          const request = mobileToken
            ? WebLoginWithMobileToken(mobileToken)
            : LoginWithEmailAPI("", "", "", "", cookieToken);
          mobileRequestRef.current = { key, promise: withAuthTimeout(request) };
        }
        mobileRequestRef.current.promise
          .then((response) => {
            if (!isCurrent()) return;
            const result = classifyMobileAuthResponse(response);
            if (result.status === "error") throw new Error("Mobile session verification unavailable");
            if (result.status === "rejected") {
              resetMobileAuth();
              const current = locationRef.current;
              if (source === "url" && current.token === mobileToken) router.replace(withoutAuthToken(current.pathname, current.search));
              return;
            }
            const detail = result.detail;
            if (mobileToken) {
              setSession("token", mobileToken);
              if (!SESSION_BASED_LOGIN) {
                try { localStorage.setItem("token", mobileToken); } catch (_) {}
              }
            }
            setSession("LoginUser", true);
            setSession("loginUserDetail", detail);
            setislogin(true);
            setLoginUserDetail(detail);
            if (detail.Token) {
              try { Cookies.set("userLoginCookie", detail.Token, AUTH_COOKIE_OPTIONS); } catch (_) {}
            }
            const current = locationRef.current;
            if (source === "url" && current.token === mobileToken) {
              const requested = current.returnTo;
              const isAuthPage = (path) => restrictedPaths.some((item) => {
                const currentPath = path.split(/[?#]/)[0].toLowerCase();
                const authPath = item.toLowerCase();
                return currentPath === authPath || currentPath.startsWith(`${authPath}/`);
              });
              const destination = requested && !isAuthPage(requested) ? requested : isAuthPage(current.pathname) ? MOBILE_APP_REDIRECT_PATH : withoutAuthToken(current.pathname, current.search);
              router.replace(destination);
            }
          })
          .catch(() => {
            if (!isCurrent()) return;
            authErrorRef.current = "Session verification is unavailable. Please retry.";
            setAuthError(authErrorRef.current);
            setislogin(savedAuth.isLoggedIn);
            setLoginUserDetail(savedAuth.loginUserDetail);
          })
          .finally(() => {
            if (!isCurrent()) return;
            mobilePendingRef.current = false;
            mobileRequestRef.current = null;
            setIsLoading(false);
          });
      }
      setLocalData(storeInit);
      return;
    }

    if (!isMobileApp) {
      if (cookieValue) {
        hasInitializedAuth.current = true;
        setIsLoading(true);
        LoginWithEmailAPI("", "", "", "", cookieValue)
          .then((response) => {
            if (response?.Data?.rd[0]?.stat === 1) {
              const userDetail = response.Data.rd[0];
              const pkgId = userDetail?.PackageId ?? userDetail?.packageId ?? userDetail?.PackageID;
              Cookies.set("userLoginCookie", userDetail?.Token, AUTH_COOKIE_OPTIONS);
              Cookies.set("LoginUser", "true", AUTH_COOKIE_OPTIONS);
              if (pkgId != null && pkgId !== "" && String(pkgId) !== "undefined" && String(pkgId) !== "null") {
                Cookies.set("userPackageId", String(pkgId), AUTH_COOKIE_OPTIONS);
              }
              syncUserDetailToCookies(userDetail, storeInit);
              setislogin(true);
              setSession("LoginUser", true);
              setSession("loginUserDetail", userDetail);
              setLoginUserDetail(userDetail);
              if (redirectEmailUrl) {
                router.replace(redirectEmailUrl);
              } else if (pathname.startsWith("/accountdwsr")) {
                router.replace("/accountdwsr");
              } else if (pathname === getSession("previousUrl")) {
                router.replace(getSession("previousUrl"));
              } else {
              }
            } else {
              removeSession("LoginUser");
              removeSession("loginUserDetail");
              syncUserDetailToCookies(null, storeInit);
              Cookies.remove("userLoginCookie", { path: "/" });
              Cookies.remove("LoginUser", { path: "/" });
              setislogin(false);
              setLoginUserDetail(null);
            }
          })
          .catch((err) => {
            console.error("Login API verification error:", err);
            removeSession("LoginUser");
            removeSession("loginUserDetail");
            syncUserDetailToCookies(null, storeInit);
            Cookies.remove("userLoginCookie", { path: "/" });
            Cookies.remove("LoginUser", { path: "/" });
            setislogin(false);
            setLoginUserDetail(null);
          })
          .finally(() => setIsLoading(false));
      } else {
        removeSession("LoginUser");
        removeSession("loginUserDetail");
        syncUserDetailToCookies(null, storeInit);
        Cookies.remove("userLoginCookie", { path: "/" });
        Cookies.remove("LoginUser", { path: "/" });
        setislogin(false);
        setLoginUserDetail(null);
        setIsLoading(false);
        hasInitializedAuth.current = true;
      }
    }

    setLocalData(storeInit);
  }, [token, storeInit, isMobileApp, pathname, redirectEmailUrl, router, searchParams, setLoginUserDetail, setislogin, retryCount]);

  useEffect(() => {
    if (isLoading || (isMobileApp && (mobilePendingRef.current || authErrorRef.current))) return;

    const currentSearch = searchParams.toString();
    const fullPath = withoutAuthToken(pathname, currentSearch);

    const pathSegments = pathname?.split("/") || [];
    const kSegment = pathSegments.find((s) => s.includes("K="));
    const pathKey = kSegment?.split("?")[0]?.split("K=")[1];
    let albumSecurityId = null;
    let decodeError = false;

    try {
      if (pathKey) {
        albumSecurityId = atob(decodeURIComponent(pathKey));
      } else if (searchParams.get("SK")) {
        albumSecurityId = searchParams.get("SK");
      } else if (searchParams.get("SecurityKey")) {
        albumSecurityId = searchParams.get("SecurityKey");
      }
    } catch (e) {
      console.warn("Invalid base64 securityKey:", e);
      decodeError = true;
    }

    if (pathname === "/p" || pathname.startsWith("/p/")) {
      if (islogin !== true) {
        if (decodeError || (albumSecurityId !== null && albumSecurityId > 0)) {
          redirectToLogin({ isMobileApp, returnTo: fullPath, router, location: window.location });
          console.log(hasInitializedAuth, "hasInitializedAuth");

          return;
        }
      }
    }

    if (islogin === false) {
      const isProtectedPage = protectedPages.some((page) => pathname === page || pathname.startsWith(page + "/"));
      if (isProtectedPage) {
        redirectToLogin({ isMobileApp, returnTo: fullPath, router, location: window.location });
        console.log(hasInitializedAuth, "hasInitializedAuth");

        return;
      }
    }

    if (Number(storeInit?.IsB2BWebsite) === 1) {
      if (islogin === false) {
        const isShopPage = pathname === "/p" || pathname.startsWith("/p/") || pathname === "/d" || pathname === "/blogs/" || pathname.startsWith("/d/") || pathname === "/cartPage" || pathname.startsWith("/cartPage/");
        const pathLower = pathname?.toLowerCase() || "";
        const isPublicPage = (isMobileApp && pathLower === "/profile") || publicPages.some((page) => {
          const pLower = page.toLowerCase();
          return pathLower === pLower || pathLower.startsWith(pLower + "/");
        });
        if (isShopPage) {
          redirectToLogin({ isMobileApp, returnTo: fullPath, router, location: window.location });
          console.log(hasInitializedAuth, "hasInitializedAuth");

          return;
        } else if (!isPublicPage) {
          console.log(islogin, "islogin 190")
          router.replace("/");
          console.log(hasInitializedAuth, "hasInitializedAuth");

          return;
        }
      }
    }
  }, [isLoading, islogin, pathname, searchParams, storeInit, router, isMobileApp]);

  useEffect(() => {
    if (isLoading || (isMobileApp && (mobilePendingRef.current || authErrorRef.current))) return;
    const pathLower = pathname?.toLowerCase() || "";
    if (isMobileApp && islogin === false && pathLower !== "/login" && restrictedPaths.some((path) => pathLower === path.toLowerCase() || pathLower.startsWith(`${path.toLowerCase()}/`))) {
      redirectToLogin({ isMobileApp: true, returnTo: redirectEmailUrl || "/", router, location: window.location });
      return;
    }
    if (islogin === true && !isLoading) {
      if (restrictedPaths?.some((path) => {
        const pLower = path.toLowerCase();
        return pathLower === pLower || pathLower.startsWith(pLower + "/");
      })) {
        if (redirectEmailUrl) {
          console.log(islogin, "islogin 212")
          console.log(hasInitializedAuth, "hasInitializedAuth");
          router.replace(redirectEmailUrl);
        } else {
          console.log(islogin, "islogin 216")
          console.log(hasInitializedAuth, "hasInitializedAuth");
          router.replace(MOBILE_APP_REDIRECT_PATH);
        }
      }
    }
  }, [islogin, isLoading, pathname, redirectEmailUrl, router, storeInit?.domain, isMobileApp]);

  // if (islogin !== true) {
  //   const pathSegments = pathname?.split("/") || [];
  //   const kSegment = pathSegments.find((s) => s.includes("K="));
  //   const pathKey = kSegment?.split("?")[0]?.split("K=")[1];
  //   let albumSecurityId = null;
  //   let decodeError = false;
  //   try {
  //     if (pathKey) {
  //       albumSecurityId = atob(decodeURIComponent(pathKey));
  //     } else if (searchParams.get("SK")) {
  //       albumSecurityId = searchParams.get("SK");
  //     } else if (searchParams.get("SecurityKey")) {
  //       albumSecurityId = searchParams.get("SecurityKey");
  //     }
  //   } catch (e) {
  //     decodeError = true;
  //   }

  //   if (pathname === "/p" || pathname.startsWith("/p/")) {
  //     if (decodeError || (albumSecurityId !== null && albumSecurityId > 0)) {
  //       return <div></div>;
  //     }
  //   }

  //   if (storeInit?.IsB2BWebsite === 1) {
  //     if (pathname === "/p" || pathname.startsWith("/p/") || pathname === "/d" || pathname.startsWith("/d/") || pathname === "/cartPage" || pathname.startsWith("/cartPage/")) {
  //       return <div></div>;
  //     }
  //   }
  // }

  const value = {
    localData,
    setLocalData,
    isRestoring: isLoading,
    authError,
    loginUrl: (returnTo) => loginHref(isMobileApp, returnTo),
    nativeLogin: isMobileApp,
    retryAuth: () => {
      if (isMobileApp && mobilePendingRef.current) return;
      hasInitializedAuth.current = false;
      mobileRequestRef.current = null;
      authErrorRef.current = null;
      setAuthError(null);
      setIsLoading(true);
      setRetryCount((count) => count + 1);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
