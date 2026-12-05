const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { transform } = require("next/dist/build/swc");
const root = path.resolve(__dirname, "..");
const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
const defaults = (value) => ({ __esModule: true, default: value });
const config = { SESSION_BASED_LOGIN: false, AUTH_COOKIE_OPTIONS: { path: "/", expires: 3 }, purgePersistentAuthStorage: () => {} };

async function load(file, modules = {}, globals = {}) {
  const { code } = await transform(fs.readFileSync(path.join(root, file), "utf8"), { filename: file, jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } }, target: "es2020" }, module: { type: "commonjs" } });
  const compiledModule = { exports: {} };
  vm.runInNewContext(code, { module: compiledModule, exports: compiledModule.exports, require: (id) => id === "react/jsx-runtime" ? jsx : modules[id] || {}, URLSearchParams, URL, Event, setTimeout, clearTimeout, btoa, console, ...globals });
  return compiledModule.exports;
}

function storage(values = {}) {
  const data = new Map(Object.entries(values));
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: (key) => data.delete(key), clear: () => data.clear() };
}

function hooks() {
  const slots = [];
  let cursor = 0, effects = [], previousDeps = [], cleanups = [];
  const react = {
    createContext: () => ({ Provider: "Provider" }),
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial; return [slots[i], (value) => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }]; },
    useRef(initial) { const i = cursor++; if (!(i in slots)) slots[i] = { current: initial }; return slots[i]; },
    useMemo: (fn) => fn(), useCallback: (fn) => fn,
    useEffect: (fn, deps) => effects.push({ fn, deps }),
  };
  return { react, render: (fn) => { cursor = 0; effects = []; return fn(); }, commit: () => effects.forEach(({ fn, deps }, index) => {
    if (!previousDeps[index] || deps.some((value, i) => !Object.is(value, previousDeps[index][i]))) { cleanups[index]?.(); previousDeps[index] = deps; cleanups[index] = fn(); }
  }), effects: () => effects, unmount: () => { cleanups.forEach((cleanup) => cleanup?.()); previousDeps = []; cleanups = []; } };
}

let auth, mobile;
before(async () => {
  auth = await load("app/(core)/utils/authSessionState.js");
  mobile = await load("app/(core)/utils/mobileAuth.js", { "./authSessionState": auth });
});

test("encoded mobile cookies restore a session without a desktop login token", () => {
  const user = { id: 42, firstname: "Test" };
  for (const detail of [user, JSON.stringify(user), encodeURIComponent(JSON.stringify(user)), encodeURIComponent(encodeURIComponent(JSON.stringify(user)))]) {
    const saved = auth.getAuthSessionState({ loginFlag: "true", userDetail: detail });
    assert.equal(saved.isLoggedIn, true);
    assert.equal(saved.loginUserDetail.id, 42);
  }
});

test("logout, expired cookies, and invalid detail do not restore stale local users", () => {
  assert.equal(auth.getAuthSessionState({ loginFlag: false, userDetail: { id: 42 }, loginToken: "old-token" }).isLoggedIn, false);
  assert.equal(auth.getAuthSessionState({ userDetail: { id: 42 } }).isLoggedIn, false);
  for (const userDetail of ["invalid", "%", {}, [], { id: 0 }]) assert.equal(auth.getAuthSessionState({ loginFlag: "true", userDetail }).isLoggedIn, false);
});

test("server initialization reads the same mobile cookie snapshot", async () => {
  const jar = { LoginUser: "true", loginUserDetail: encodeURIComponent(encodeURIComponent(JSON.stringify({ id: 42 }))) };
  const server = await load("app/(core)/utils/GlobalFunctions/GlobalFunctions.js", { "next/headers": { cookies: async () => ({ get: (key) => jar[key] == null ? undefined : { value: jar[key] } }) }, "../authSessionState": auth });
  const state = await server.GetInitialAuthState();
  assert.equal(state.isLoggedIn, true);
  assert.equal(state.loginUserDetail.id, 42);
});

test("full profile backup restores with mobile cookies and is ignored when cookies expire", async () => {
  for (const expired of [false, true]) {
    const jar = expired ? {} : { LoginUser: "true", loginUserDetail: encodeURIComponent(JSON.stringify({ id: 42 })) };
    const session = storage();
    const local = storage({ loginUserDetail: JSON.stringify({ id: 42, firstname: "Full profile" }) });
    const data = await load("app/(core)/utils/FetchSessionData.js", { "@/app/(core)/utils/authConfig": config, "./authSessionState": auth, "js-cookie": defaults({ get: (key) => jar[key] }) }, { window: {}, sessionStorage: session, localStorage: local });
    assert.equal(data.getSession("loginUserDetail")?.firstname ?? null, expired ? null : "Full profile");
  }
});

test("store hydration begins logged in and updates the customer ID from restored state", async () => {
  const h = hooks();
  const fullUser = { id: 42, firstname: "Test" };
  const store = await load("app/(core)/contexts/StoreProvider.js", {
    react: h.react, "../utils/authSessionState": auth,
    "../utils/FetchSessionData": { getSession: (key) => key === "LoginUser" ? true : fullUser },
    "js-cookie": defaults({ get: (key) => key === "LoginUser" ? "true" : undefined }), "@/app/env": { LocalSetup: "fgstore.mapp" },
    "../utils/VisitorId": { getOrCreateVisitorId: () => "visitor" }, "../utils/isB2B": { isB2BWebsite: () => false },
  }, { window: {} });
  const props = { storeInit: { IsB2BWebsite: 0 }, initialIsLoggedIn: true, initialLoginUserDetail: { id: 42 } };
  let value = h.render(() => store.StoreProvider(props)).props.value;
  assert.equal(value.islogin, true);
  assert.equal(value.finalId, "42");
  h.effects().find(({ fn }) => fn.toString().includes("getAuthSessionState")).fn();
  value = h.render(() => store.StoreProvider(props)).props.value;
  assert.equal(value.loginUserDetail.firstname, "Test");
  value.setLoginUserDetail({ id: 43 });
  assert.equal(h.render(() => store.StoreProvider(props)).props.value.finalId, "43");
});

async function authHarness({ flag, detail, token, savedToken, localToken, cookieToken, cookieExpired = false, b2b = 1, pathname = "/profile", verify = async () => undefined, verifyCookie = async () => undefined } = {}) {
  const h = hooks(), routes = [], nativeRoutes = [], calls = [];
  let currentPath = pathname;
  let params = new URLSearchParams(token ? { token, drawer: "about-us" } : {});
  const values = { LoginUser: flag, loginUserDetail: detail, token: savedToken };
  const jar = cookieExpired ? {} : { LoginUser: flag, userLoginCookie: cookieToken };
  const browser = new EventTarget();
  browser.location = { assign: (href) => { nativeRoutes.push(href); routes.push(href); } };
  const local = storage(localToken ? { token: localToken } : {});
  const router = { replace: (route) => routes.push(route) };
  const store = { islogin: Boolean(flag), loginUserDetail: detail };
  store.setislogin = (value) => { store.islogin = value; };
  store.setLoginUserDetail = (value) => { store.loginUserDetail = value; };
  const provider = await load("app/(core)/contexts/AuthProvider.js", {
    react: h.react,
    "@/app/(core)/utils/authConfig": config,
    "../utils/authSessionState": auth,
    "../utils/mobileAuth": mobile,
    "./StoreProvider": { useStore: () => store },
    "next/navigation": { useRouter: () => router, usePathname: () => currentPath, useSearchParams: () => params },
    "js-cookie": defaults({ get: (key) => jar[key], set: (key, value) => { jar[key] = value; }, remove: (key) => { delete jar[key]; } }),
    "../utils/FetchSessionData": { getSession: (key) => values[key], setSession: (key, value) => { values[key] = value; }, removeSession: (key) => { delete values[key]; } },
    "../utils/product/pricingPolicy": { syncUserDetailToCookies: () => {} },
    "../utils/API/Auth/WebLoginWithMobileToken": { WebLoginWithMobileToken: (value) => { calls.push(value); return verify(value); } },
    "../utils/API/Auth/LoginWithEmailAPI": { LoginWithEmailAPI: (...args) => { calls.push(args[4]); return verifyCookie(args[4]); } },
  }, { window: browser, localStorage: local, console: { log: () => {}, error: () => {}, warn: () => {} } });
  const init = { domain: "nxtmobileapp.web", IsB2BWebsite: b2b };
  const render = () => h.render(() => provider.AuthProvider({ storeInit: init, theme: "fgstore.mapp" }));
  return { render, commit: h.commit, unmount: h.unmount, routes, nativeRoutes, calls, store, values, jar, browser, local,
    navigate: (path, query = "") => { currentPath = path; params = new URLSearchParams(query); },
  };
}

test("authenticated mobile refresh stays on profile without another login call", async () => {
  const h = await authHarness({ flag: true, detail: { id: 42, firstname: "Test" } });
  h.render(); h.commit(); h.render(); h.commit();
  assert.equal(h.store.islogin, true);
  assert.equal(h.routes.length, 0);
  assert.equal(h.calls.length, 0);
});

test("stored native token is verified on the current route and never forces home", async () => {
  let resolve;
  const h = await authHarness({ savedToken: "saved-native-token", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit();
  assert.deepEqual(h.calls, ["saved-native-token"]);
  assert.equal(h.routes.length, 0);
  resolve({ Data: { rd: [{ stat: 1, id: 42 }] } });
  await new Promise((done) => setImmediate(done));
  h.render(); h.commit();
  assert.equal(h.store.islogin, true);
  assert.equal(h.routes.length, 0);
});

test("native URL-token cleanup preserves the route and other parameters", async () => {
  const h = await authHarness({ token: "native-token", pathname: "/profile", verify: async () => ({ Data: { rd: [{ stat: 1, id: 42 }] } }) });
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(h.routes, ["/profile?drawer=about-us"]);
});

test("mobile guests opening a web login route are handed to Flutter login", async () => {
  const h = await authHarness({ flag: false, pathname: "/LoginOption" });
  h.render(); h.commit(); h.render(); h.commit();
  assert.deepEqual(h.nativeRoutes, ["/login?LoginRedirect=%2F"]);
});

test("expired cookies cannot be replaced by stale session login flags", async () => {
  const h = await authHarness({ flag: true, detail: { id: 42 }, cookieExpired: true, pathname: "/LoginOption" });
  h.render(); h.commit(); h.render(); h.commit();
  assert.equal(h.store.islogin, false);
  assert.equal(h.store.loginUserDetail, null);
  assert.deepEqual(h.nativeRoutes, ["/login?LoginRedirect=%2F"]);
});

test("pending mobile verification does not trigger protected-route redirects", async () => {
  const h = await authHarness({ savedToken: "native-token", pathname: "/account", verify: () => new Promise(() => {}) });
  h.render(); h.commit(); h.render(); h.commit();
  assert.equal(h.routes.length, 0);
});

test("homepage wrapper performs no separate authentication or redirect", async () => {
  const wrapper = await load("app/theme/fgstore.mapp/home/TokenWrapper.jsx");
  assert.equal(wrapper.default({ children: "homepage" }), "homepage");
});

test("master initialization no longer sends logged-in mobile users home when native token is absent", async () => {
  const h = hooks(), routes = [];
  const modules = {
    react: h.react,
    "js-cookie": defaults({ get: () => "visitor" }),
    "../utils/FetchSessionData": { getSession: (key) => key === "LoginUser" ? true : key === "loginUserDetail" ? { id: 42 } : null, removeSession: () => {}, setSession: () => {} },
    "../utils/product/pricingPolicy": { getPricingPolicyParams: () => ({}) },
    "./StoreProvider": { useStore: () => ({ islogin: true, loginUserDetail: { id: 42 } }) },
    "../utils/VisitorId": { getOrCreateVisitorId: () => "visitor" },
    "next/navigation": { useSearchParams: () => new URLSearchParams() },
    "../hooks/useLocationRd": { useNextRouterLikeRR: () => ({ push: (route) => routes.push(route) }) },
  };
  for (const [file, name] of [["Combo/CurrencyComboAPI", "CurrencyComboAPI"], ["Combo/MetalColorCombo", "MetalColorCombo"], ["Combo/ColorStoneQualityColorComboAPI", "ColorStoneQualityColorComboAPI"], ["Combo/DiamondQualityColorComboAPI", "DiamondQualityColorComboAPI"], ["Auth/CountryCodeListApi", "CountryCodeListApi"], ["Auth/RegisterMasterApi", "RegisterMasterApi"], ["Combo/MetalTypeComboAPI", "MetalTypeComboAPI"]]) modules[`@/app/(core)/utils/API/${file}`] = { [name]: async () => ({ Data: { rd: [] } }) };
  const master = await load("app/(core)/contexts/MasterProvider.js", modules, { window: {}, setTimeout: () => 0, clearTimeout: () => {}, console: { log: () => {}, error: () => {} } });
  h.render(() => master.MasterProvider({ getStoreInit: { domain: "nxtmobileapp.web", IsB2BWebsite: 0 }, getCompanyInfoData: {} }));
  h.commit();
  await new Promise((done) => setImmediate(done));
  assert.equal(routes.length, 0);
});

test("master loads the active diamond price list and discards responses after an account change", async () => {
  const h = hooks();
  const session = new Map([["diamondPriceList", [{ rate: "stale" }]]]);
  const requests = [];
  const oldUser = { id: 42, userid: "customer@example.test", Customerdiamondpricelistname: "Customer", diamondpricelistname: "Policy" };
  const store = { islogin: false, loginUserDetail: oldUser };
  const pricing = await load("app/(core)/utils/product/pricingPolicy.js", {
    "../FetchSessionData.js": { getSession: () => true },
  }, { window: {} });
  const api = await load("app/(core)/utils/API/Combo/DiamondPriceList.js", {
    "../CommonAPI/CommonAPI": {
      CommonAPI: (body) => new Promise((resolve) => requests.push({
        con: JSON.parse(body.con), payload: JSON.parse(body.p), resolve,
      })),
    },
  });
  const diamondGrouping = await load("app/(core)/utils/product/diamondPriceList.js");
  const master = await load("app/(core)/contexts/MasterProvider.js", {
    react: h.react,
    "js-cookie": defaults({ get: () => "visitor" }),
    "../utils/FetchSessionData": {
      getSession: (key) => session.get(key),
      removeSession: (key) => session.delete(key),
      setSession: (key, value) => session.set(key, value),
    },
    "../utils/VisitorId": { getOrCreateVisitorId: () => "visitor" },
    "../utils/product/pricingPolicy": pricing,
    "../utils/product/diamondPriceList": diamondGrouping,
    "./StoreProvider": { useStore: () => store },
    "@/app/(core)/utils/API/Combo/DiamondPriceList": api,
  }, { window: {}, setTimeout: () => 0, clearTimeout: () => {}, console: { log: () => {}, error: () => {} } });
  const props = { getStoreInit: { FrontEnd_RegNo: "store", diamondpricelistname: "Default" } };
  const render = () => {
    const output = h.render(() => master.MasterProvider(props));
    h.commit();
    return output.props.value;
  };
  const settle = () => new Promise((resolve) => setImmediate(resolve));

  render();
  assert.equal(session.has("diamondPriceList"), false);
  assert.equal(requests[0].con.mode, "getDiamondPriceList");
  assert.equal(requests[0].con.appuserid, "");
  assert.deepEqual(requests[0].payload, { FrontEnd_RegNo: "store", Customerdiamondpricelistname: "Default" });

  store.islogin = true;
  render();
  assert.equal(requests[1].con.appuserid, oldUser.userid);
  assert.equal(requests[1].payload.Customerdiamondpricelistname, "Customer");
  requests[1].resolve({ Data: { rd: [{
    rate: 123, TypeId: 66, TypeName: "Natural", QualityId: 12, Quality: "VS", ColorId: 7, color: "EF",
  }] } });
  requests[0].resolve({ Data: { rd: [{ rate: 999 }] } });
  await settle();
  assert.equal(session.get("diamondPriceList")[0].rate, 123);
  assert.equal(render().diamondPriceGroups[0].label, "Natural");

  store.loginUserDetail = { id: 43, diamondpricelistName: "Other policy" };
  assert.equal(render().diamondPriceGroups.length, 0);
  assert.equal(requests[2].payload.Customerdiamondpricelistname, "Other policy");
  assert.equal(session.has("diamondPriceList"), false);
  requests[2].resolve({ Data: { rd: [{ stat: "0" }] } });
  await settle();
  assert.equal(session.has("diamondPriceList"), false);

  store.islogin = false;
  render();
  assert.equal(requests[3].payload.Customerdiamondpricelistname, "Default");
  render();
  assert.equal(requests.length, 4);
});

test("profile displays restored compact or full users without a login prompt", async () => {
  let store;
  const profile = await load("app/theme/fgstore.mapp/ProfilePage/page.js", {
    "@/app/(core)/contexts/StoreProvider": { useStore: () => store },
    "@/app/(core)/contexts/AuthProvider": { useAuth: () => ({ isRestoring: false, nativeLogin: true, loginUrl: (target) => mobile.loginHref(true, target) }) },
    "next/navigation": { useRouter: () => ({}), usePathname: () => "/profile", useSearchParams: () => new URLSearchParams() },
    "@mui/material": { Box: "Box", Typography: "Typography", Avatar: "Avatar" },
  });
  const text = (node) => !node ? "" : Array.isArray(node) ? node.map(text).join(" ") : typeof node === "object" ? text(node.props?.children) : String(node);
  for (const detail of [{ id: 42 }, { id: 42, firstname: "Test" }]) {
    store = { islogin: true, loginUserDetail: detail };
    const rendered = text(profile.default());
    assert.ok(rendered.includes("Welcome back"));
    assert.ok(!rendered.includes("Log in to get exclusive offers"));
    assert.ok(!rendered.includes("undefined"));
  }
  store = { islogin: false, loginUserDetail: { id: 42, firstname: "Stale user" } };
  const guest = text(profile.default());
  assert.ok(guest.includes("Log in to get exclusive offers"));
  assert.ok(!guest.includes("Stale user"));
});

test("unified logout removes cookies, backup profile, session values, and globals", async () => {
  const jar = { LoginUser: "true", loginUserDetail: "saved", userLoginCookie: "saved" };
  const local = storage({ loginUserDetail: "saved", LoginUser: "true", token: "saved" });
  const session = storage({ loginUserDetail: "saved", LoginUser: "true" });
  const browser = { location: { hostname: "localhost", pathname: "/profile" }, __LOGIN_USER__: true, __LOGIN_USER_DETAIL__: { id: 42 } };
  const logout = await load("app/(core)/utils/authLogout.js", { "js-cookie": defaults({ remove: (key) => { delete jar[key]; } }), "./product/pricingPolicy.js": { clearPolicyCookies: () => {} } }, { window: browser, document: { cookie: "" }, localStorage: local, sessionStorage: session });
  logout.logoutUser({ redirectUrl: null });
  assert.equal(Object.keys(jar).length, 0);
  assert.equal(local.getItem("loginUserDetail"), null);
  assert.equal(session.getItem("LoginUser"), null);
  assert.equal(browser.__LOGIN_USER__, false);
  assert.equal(browser.__LOGIN_USER_DETAIL__, null);
});

test("native token priority is URL, session, then persistent storage", () => {
  for (const value of [null, undefined, "", "  ", "undefined", "NULL", "false", "0"]) assert.equal(mobile.normalizeMobileToken(value), null);
  assert.equal(mobile.readMobileToken({ urlToken: " incoming ", readSession: () => "session", readLocal: () => "local", persistent: true }).token, "incoming");
  assert.equal(mobile.readMobileToken({ urlToken: "null", readSession: () => "session", readLocal: () => "local", persistent: true }).source, "session");
  assert.equal(mobile.readMobileToken({ readSession: () => { throw new Error("blocked"); }, readLocal: () => "local", persistent: true }).source, "local");
  assert.equal(mobile.readMobileToken({ readSession: () => null, readLocal: () => "local", persistent: false }).token, null);
});

test("return URLs stay internal and never forward the native token", () => {
  assert.equal(mobile.safeAuthRedirect("/p/rings?page=2&token=secret#products"), "/p/rings?page=2#products");
  assert.equal(mobile.safeAuthRedirect("%2Fp%2Frings%3Fpage%3D2"), "/p/rings?page=2");
  assert.equal(mobile.safeAuthRedirect("/p/Gold%20Rings?q=white gold"), "/p/Gold%20Rings?q=white+gold");
  for (const target of ["https://other.test", "//other.test", "javascript:alert(1)", "/\\other.test", "/%2fother.test", "/%252fother.test", "/safe/../%252fother.test", "/%5cother.test", "/%", "/\nother.test"]) assert.equal(mobile.safeAuthRedirect(target), null, target);
});

test("an incoming token is persisted only after successful verification", async () => {
  let resolve;
  const h = await authHarness({ flag: true, detail: { id: 7 }, token: "new-token", savedToken: "old-token", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit();
  assert.equal(h.values.token, "old-token");
  assert.equal(h.local.getItem("token"), null);
  resolve({ Data: { rd: [{ stat: 1, id: 8 }] } });
  await new Promise((done) => setImmediate(done));
  assert.equal(h.values.token, "new-token");
  assert.equal(h.local.getItem("token"), "new-token");
  assert.equal(h.store.loginUserDetail.id, 8);
});

test("persistent native token can restore a fresh tab", async () => {
  const h = await authHarness({ localToken: "local-token", verify: async () => ({ Data: { rd: [{ stat: 1, id: 42 }] } }) });
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(h.calls, ["local-token"]);
  assert.equal(h.store.islogin, true);
  assert.equal(h.routes.length, 0);
});

test("a late response cannot overwrite a newer native login", async () => {
  const pending = {};
  const h = await authHarness({ token: "token-A", verify: (token) => new Promise((resolve) => { pending[token] = resolve; }) });
  h.render(); h.commit();
  h.navigate("/d/ring", "token=token-B&keep=1");
  h.render(); h.commit();
  pending["token-B"]({ Data: { rd: [{ stat: 1, id: 2 }] } });
  await new Promise((done) => setImmediate(done));
  pending["token-A"]({ Data: { rd: [{ stat: 1, id: 1 }] } });
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.loginUserDetail.id, 2);
  assert.equal(h.values.token, "token-B");
  assert.deepEqual(h.routes, ["/d/ring?keep=1"]);
});

test("logout cancels pending native restoration", async () => {
  let resolve;
  const h = await authHarness({ token: "pending-token", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit();
  h.browser.dispatchEvent(new Event(mobile.AUTH_LOGOUT_EVENT));
  resolve({ Data: { rd: [{ stat: 1, id: 42 }] } });
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.islogin, false);
  assert.equal(h.store.loginUserDetail, null);
  assert.equal(h.values.token, undefined);
  assert.equal(h.routes.length, 0);
});

test("unmounted auth provider ignores a pending response", async () => {
  let resolve;
  const h = await authHarness({ token: "pending-token", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit(); h.unmount();
  resolve({ Data: { rd: [{ stat: 1, id: 42 }] } });
  await new Promise((done) => setImmediate(done));
  assert.notEqual(h.store.islogin, true);
  assert.equal(h.values.token, undefined);
});

test("development effect replay reuses pending verification without getting stuck", async () => {
  let resolve;
  const h = await authHarness({ token: "pending-token", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit(); h.unmount(); h.render(); h.commit();
  assert.equal(h.calls.length, 1);
  resolve({ Data: { rd: [{ stat: 1, id: 42 }] } });
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.islogin, true);
  assert.equal(h.render().props.value.isRestoring, false);
});

test("network failure preserves an existing session and supports retry", async () => {
  let attempts = 0;
  const h = await authHarness({ flag: true, detail: { id: 7 }, token: "new-token", savedToken: "old-token", verify: async () => ++attempts === 1 ? { transportError: true, Data: { rd: [{ stat: 0 }] } } : { Data: { rd: [{ stat: 1, id: 8 }] } } });
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.loginUserDetail.id, 7);
  assert.equal(h.values.token, "old-token");
  const context = h.render().props.value;
  h.commit();
  assert.ok(context.authError);
  assert.equal(h.routes.length, 0);
  context.retryAuth(); h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.equal(attempts, 2);
  assert.equal(h.store.loginUserDetail.id, 8);
  assert.equal(h.render().props.value.authError, null);
});

test("rejected token clears saved auth instead of restoring stale credentials", async () => {
  const h = await authHarness({ flag: true, detail: { id: 7 }, token: "bad-token", savedToken: "old-token", verify: async () => ({ Data: { rd: [{ stat: 0 }] } }) });
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.islogin, false);
  assert.equal(h.store.loginUserDetail, null);
  assert.equal(h.values.token, undefined);
  assert.ok(h.routes.every((route) => !route.includes("bad-token")));
});

test("incomplete mobile profile can be reverified with its login cookie", async () => {
  const h = await authHarness({ cookieToken: "cookie-credential", verifyCookie: async () => ({ Data: { rd: [{ stat: 1, id: 42 }] } }) });
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(h.calls, ["cookie-credential"]);
  assert.equal(h.store.islogin, true);
  assert.equal(h.values.token, undefined);
});

test("navigation during verification is preserved instead of returning to an old page", async () => {
  let resolve;
  const h = await authHarness({ token: "incoming", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit();
  h.navigate("/p/rings", "page=2"); h.render(); h.commit();
  resolve({ Data: { rd: [{ stat: 1, id: 42 }] } });
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.islogin, true);
  assert.equal(h.routes.length, 0);
});

test("validated login honors a safe return URL", async () => {
  const h = await authHarness({ token: "incoming", verify: async () => ({ Data: { rd: [{ stat: 1, id: 42 }] } }) });
  h.navigate("/LoginOption", "token=incoming&LoginRedirect=%2Fd%2Fring%3Fmetal%3D18k");
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(h.routes, ["/d/ring?metal=18k"]);
});

test("mobile verification classifies transport failure and malformed success separately from rejection", () => {
  for (const value of [undefined, {}, { transportError: true, Data: { rd: [{ stat: 0 }] } }, { Data: { rd: [{ stat: 1 }] } }]) assert.equal(mobile.classifyMobileAuthResponse(value).status, "error");
  assert.equal(mobile.classifyMobileAuthResponse({ Data: { rd: [{ stat: 0 }] } }).status, "rejected");
});

test("verification timeout settles without leaving authentication pending forever", async () => {
  let trigger;
  const timed = await load("app/(core)/utils/mobileAuth.js", { "./authSessionState": auth }, { setTimeout: (fn) => { trigger = fn; return 0; }, clearTimeout: () => {} });
  const pending = timed.withAuthTimeout(new Promise(() => {}));
  trigger();
  await assert.rejects(pending, /timed out/);
});

test("mobile token API never sends a missing token and preserves a valid opaque token", async () => {
  const bodies = [];
  const api = await load("app/(core)/utils/API/Auth/WebLoginWithMobileToken.js", { "../../mobileAuth": mobile, "../CommonAPI/CommonAPI": { CommonAPI: async (body) => { bodies.push(body); return {}; } } });
  await api.WebLoginWithMobileToken("undefined");
  assert.equal(bodies.length, 0);
  await api.WebLoginWithMobileToken(" valid+token/= ");
  assert.equal(JSON.parse(bodies[0].p).mobiletoken, "valid+token/=");
});

test("blocked session storage does not prevent cookie reads, auth writes, or removal", async () => {
  const jar = { LoginUser: "true", loginUserDetail: encodeURIComponent(JSON.stringify({ id: 42 })) };
  const browser = {};
  let synced, cleared = false;
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  const data = await load("app/(core)/utils/FetchSessionData.js", {
    "@/app/(core)/utils/authConfig": config, "./authSessionState": auth,
    "js-cookie": defaults({ get: (key) => jar[key], set: (key, value) => { jar[key] = value; } }),
    "./product/pricingPolicy.js": { syncUserDetailToCookies: (value) => { synced = value; }, clearPolicyCookies: () => { cleared = true; } },
  }, { window: browser, sessionStorage: blocked, localStorage: blocked });
  assert.equal(data.getSession("loginUserDetail").id, 42);
  data.setSession("loginUserDetail", JSON.stringify({ id: 43 }));
  assert.equal(synced.id, 43);
  assert.equal(browser.__LOGIN_USER_DETAIL__.id, 43);
  data.setSession("LoginUser", true);
  assert.equal(jar.LoginUser, "true");
  data.removeSession("loginUserDetail");
  assert.equal(browser.__LOGIN_USER_DETAIL__, null);
  assert.equal(cleared, true);
});

test("placeholder native tokens never cause verification calls or a profile redirect", async () => {
  const h = await authHarness({ token: "undefined" });
  h.render(); h.commit(); h.render(); h.commit();
  assert.equal(h.calls.length, 0);
  assert.equal(h.store.islogin, false);
  assert.equal(h.routes.length, 0);
});

test("repeated retries while verification is pending cannot start duplicate requests", async () => {
  let resolve;
  const h = await authHarness({ token: "incoming", verify: () => new Promise((done) => { resolve = done; }) });
  h.render(); h.commit();
  h.render().props.value.retryAuth(); h.render(); h.commit();
  assert.equal(h.calls.length, 1);
  resolve({ Data: { rd: [{ stat: 1, id: 42 }] } });
  await new Promise((done) => setImmediate(done));
  assert.equal(h.store.islogin, true);
});

test("rejected native credentials redirect protected routes to login with a token-free return path", async () => {
  const h = await authHarness({ token: "rejected-secret", pathname: "/account", verify: async () => ({ Data: { rd: [{ stat: 0 }] } }) });
  h.render(); h.commit();
  await new Promise((done) => setImmediate(done));
  h.render(); h.commit();
  assert.ok(h.nativeRoutes.some((route) => route.startsWith("/login?LoginRedirect=")));
  assert.ok(h.routes.every((route) => !route.includes("rejected-secret")));
});

test("profile shows restoration and retry states instead of a false guest prompt", async () => {
  let context = { isRestoring: true }, retries = 0;
  const profile = await load("app/theme/fgstore.mapp/ProfilePage/page.js", {
    "@/app/(core)/contexts/StoreProvider": { useStore: () => ({ islogin: false, loginUserDetail: null }) },
    "@/app/(core)/contexts/AuthProvider": { useAuth: () => context },
    "next/navigation": { useRouter: () => ({}), usePathname: () => "/profile", useSearchParams: () => new URLSearchParams() },
    "@mui/material": { Box: "Box", Typography: "Typography", Avatar: "Avatar" },
  });
  const text = (node) => !node ? "" : Array.isArray(node) ? node.map(text).join(" ") : typeof node === "object" ? text(node.props?.children) : String(node);
  const nodes = (node) => !node || typeof node !== "object" ? [] : Array.isArray(node) ? node.flatMap(nodes) : [node, ...nodes(node.props?.children)];
  assert.ok(text(profile.default()).includes("Restoring your account"));
  assert.ok(!text(profile.default()).includes("Log in to get exclusive offers"));
  context = { isRestoring: false, authError: "unavailable", retryAuth: () => { retries++; } };
  const tree = profile.default();
  assert.ok(text(tree).includes("We couldn’t restore your account"));
  nodes(tree).find((node) => node.props.children === "Try again").props.onClick();
  assert.equal(retries, 1);
});

test("explicit logout blocks old stored credentials but a new URL token can log in", async () => {
  const loggedOut = await authHarness({ flag: "false", savedToken: "old-native", cookieToken: "old-cookie" });
  loggedOut.render(); loggedOut.commit();
  assert.equal(loggedOut.calls.length, 0);
  assert.equal(loggedOut.store.islogin, false);
  const incoming = await authHarness({ flag: "false", token: "new-native", verify: async () => ({ Data: { rd: [{ stat: 1, id: 42 }] } }) });
  incoming.render(); incoming.commit();
  await new Promise((done) => setImmediate(done));
  assert.equal(incoming.store.islogin, true);
});

test("B2B redirect rules accept numeric-string store flags", async () => {
  const h = await authHarness({ b2b: "1", pathname: "/p/rings" });
  h.render(); h.commit(); h.render(); h.commit();
  assert.ok(h.nativeRoutes.some((route) => route.startsWith("/login?LoginRedirect=")));
});

test("mobile login is a full Flutter navigation while website login uses its web route", () => {
  const native = [], web = [];
  const location = { assign: (href) => native.push(href) };
  const router = { replace: (href) => web.push(href) };
  mobile.redirectToLogin({ isMobileApp: true, returnTo: "/d/ring?token=secret&metal=18k", router, location });
  assert.deepEqual(native, ["/login?LoginRedirect=%2Fd%2Fring%3Fmetal%3D18k"]);
  assert.equal(web.length, 0);
  mobile.redirectToLogin({ isMobileApp: false, returnTo: "/account", router, location });
  assert.deepEqual(web, ["/LoginOption?LoginRedirect=%2Faccount"]);
});

test("Flutter login URL is not redirected to itself repeatedly", async () => {
  const h = await authHarness({ pathname: "/login" });
  h.render(); h.commit(); h.render(); h.commit();
  assert.equal(h.nativeRoutes.length, 0);
});

test("mobile profile login uses a real anchor to the Flutter login URL", async () => {
  const profile = await load("app/theme/fgstore.mapp/ProfilePage/page.js", {
    "@/app/(core)/contexts/StoreProvider": { useStore: () => ({ islogin: false }) },
    "@/app/(core)/contexts/AuthProvider": { useAuth: () => ({ isRestoring: false, nativeLogin: true, loginUrl: (target) => mobile.loginHref(true, target) }) },
    "next/navigation": { useRouter: () => ({}), usePathname: () => "/profile", useSearchParams: () => new URLSearchParams() },
    "@mui/material": { Box: "Box", Typography: "Typography", Avatar: "Avatar" },
  });
  const nodes = (node) => !node || typeof node !== "object" ? [] : Array.isArray(node) ? node.flatMap(nodes) : [node, ...nodes(node.props?.children)];
  const link = nodes(profile.default()).find((node) => node.props.href === "/login?LoginRedirect=%2Fprofile");
  assert.ok(link);
  assert.equal(link.props.component, "a");
});
