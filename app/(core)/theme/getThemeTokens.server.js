import { getWebsiteContent } from "../../../db/procedures/getWebsiteContent.js";
import { getTenantDb } from "../../../db/tenantManager.js";
import { getDomainInfo } from "../utils/getDomainInfo.js";
import { toThemeTokens } from "./themeTokens.js";

export async function getThemeTokens() {
  const { hostname } = await getDomainInfo();
  const db = getTenantDb(hostname);
  if (!db) return null;

  const result = getWebsiteContent(db, { contentType: "themesetting", isActive: true });
  if (result.Status !== "200") return null;

  return toThemeTokens(result.Data.rd[0]?.ContentJson);
}
