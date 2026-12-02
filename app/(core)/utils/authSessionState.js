const present = (value) => value != null && !["", "0", "null", "undefined", "false"].includes(String(value).trim());

/** Read both legacy URL-encoded cookies and ordinary JSON/session values. */
export function parseLoginUserDetail(value) {
  let parsed = value;
  for (let attempt = 0; attempt < 4 && typeof parsed === "string"; attempt++) {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      try {
        const decoded = decodeURIComponent(parsed);
        if (decoded === parsed) return null;
        parsed = decoded;
      } catch { return null; }
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  return present(parsed.id ?? parsed.userid) ? parsed : null;
}

/** UI session snapshot; API authorization continues to be checked by the server. */
export function getAuthSessionState({ loginFlag, userDetail, loginToken } = {}) {
  const detail = parseLoginUserDetail(userDetail);
  const explicitlyLoggedOut = loginFlag === false || loginFlag === "false";
  const flagged = loginFlag === true || loginFlag === "true";
  const isLoggedIn = !explicitlyLoggedOut && (present(loginToken) || (flagged && Boolean(detail)));
  return { isLoggedIn, loginUserDetail: isLoggedIn ? detail : null };
}
