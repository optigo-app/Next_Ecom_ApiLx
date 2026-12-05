"use server";

import { getTenantDb } from "@/db/tenantManager.js";
import { getStoreInit } from "@/db/procedures/getStoreInit.js";
import { getDomainInfo } from "./getDomainInfo.js";

/**
 * Dedicated StoreInit server action, also called directly by the server cache.
 * Keep database imports behind this boundary rather than exposing the shared
 * SQLite action barrel to the client module graph during hot updates.
 * 
 * @param {string} [customDomain=""] - Optional explicit domain
 * @returns {Promise<object>} Complete storeInit payload { Status, Message, Data, rd, rd1, rd2, rd3 }
 */
export async function fetchStoreInitData(customDomain = "") {
  try {
    let hostname = customDomain;

    if (!hostname) {
      try {
        const domainInfo = await getDomainInfo();
        hostname = domainInfo?.hostname || "";
      } catch {
        hostname = "";
      }
    }

    const targetDomain = hostname.split(":")[0].trim();

    if (!targetDomain) {
      return {
        Status: "400",
        Message: "Domain is required and could not be determined. Please specify a domain parameter.",
        Data: { rd: [{}], rd1: [], rd2: [{}] },
        rd: [{}],
        rd1: [],
        rd2: [{}],
        isMissing: true,
      };
    }

    const storeInitResp = getStoreInit(getTenantDb(targetDomain), { domain: targetDomain });

    const hasData = storeInitResp?.Data?.rd && storeInitResp.Data.rd.length > 0;

    if (!hasData || storeInitResp?.isMissing) {
      return {
        Status: storeInitResp?.Status === "500" ? "500" : "404",
        Message: storeInitResp?.Message || `StoreInit data not found for '${targetDomain}'. Please push StoreInit data first.`,
        Data: { rd: [{}], rd1: [], rd2: [{}] },
        rd: [{}],
        rd1: [],
        rd2: [{}],
        isMissing: true,
      };
    }

    return {
      Status: "200",
      Message: "Request processed successfully.",
      Data: storeInitResp.Data,
      rd: storeInitResp.Data.rd,
      rd1: storeInitResp.Data.rd1,
      rd2: storeInitResp.Data.rd2,
      rd3: storeInitResp.Data.rd3
    };
  } catch (error) {
    console.error("❌ Error loading StoreInit data from SQLite:", error.message);
    return {
      Status: "500",
      Message: error.message,
      Data: { rd: [{}], rd1: [], rd2: [{}] },
      rd: [{}],
      rd1: [],
      rd2: [{}]
    };
  }
}

export default fetchStoreInitData;
