import { getGroupedWebsiteConfig } from "@/app/(core)/utils/sqlite/websiteContentConfig";
import { normalizeWebContent } from "./normalizeWebContent";

/**
 * Server-side helper function to fetch and normalize Website Content Management data.
 * Can be used in Next.js Server Components, Server Actions, Route Handlers, Layouts, and Metadata.
 *
 * NOTE: Robust error handling without silent fake fallbacks. If tenant DB or data is unavailable,
 * isError is set to true and the exact error is returned for proper error handling.
 *
 * @param {object} [options={}]
 * @param {string} [options.domain] - Optional tenant domain override
 * @param {boolean} [options.bypassCache=false] - Bypass memory and disk cache to query SQLite directly
 * @param {number} [options.ttlMs] - Cache expiration in milliseconds (default 1 hour)
 * @returns {Promise<{
 *   success: boolean,
 *   isError: boolean,
 *   error: string|null,
 *   domain: string,
 *   source: string,
 *   raw: object,
 *   categoryConfig: object|null,
 *   categories: Array,
 *   collectionConfig: object|null,
 *   collections: Array,
 *   branding: object|null,
 *   seo: object|null,
 *   announcement: object|null,
 *   showroom: object|null,
 *   marquee: object|null,
 *   craftsmanship: object|null,
 *   exhibitionconfig: object|null,
 *   designlibrary: object|null,
 *   sequenceconfig: object|null,
 *   banners: Array,
 *   bannersByType: object,
 *   bannerConfig: object|null,
 *   getBannersByType: (typeKey: string) => Array,
 *   themeSetting: object|null,
 *   pageTemplates: Array
 * }>}
 */
export async function getWebContentManagement(options = {}) {
  try {
    const result = await getGroupedWebsiteConfig(options);
    

console.log("TCL: getWebContentManagement -> result", result)
    if (!result || !result.success) {
      const errorMessage = result?.error || "Failed to retrieve website content management configuration.";
      const emptyNormalized = normalizeWebContent({});
      return {
        success: false,
        isError: true,
        error: errorMessage,
        domain: result?.domain || options.domain || "default",
        source: result?.source || "error",
        ...emptyNormalized,
      };
    }

    const normalized = normalizeWebContent(result.data);

    const rawBanner = result.data?.banner || {};
const banners = Array.isArray(rawBanner.banners) ? rawBanner.banners : [];

const bannersByType =
  rawBanner.byType && Object.keys(rawBanner.byType).length
    ? rawBanner.byType
    : banners.reduce((acc, b) => {
        const key = b?.TypeKey;
        if (!key) return acc;
        (acc[key] ||= []).push(b);
        return acc;
      }, {});

const getBannersByType = (typeKey) => bannersByType?.[typeKey] || [];

return {
  success: true,
  isError: false,
  error: null,
  domain: result.domain,
  source: result.source,
  ...normalized,
  banners,
  bannersByType,
  bannerConfig: rawBanner.config || null,
  getBannersByType,
};
  } catch (err) {
    const emptyNormalized = normalizeWebContent({});
    return {
      success: false,
      isError: true,
      error: err?.message || "Unexpected error while fetching website content management data on server.",
      domain: options.domain || "default",
      source: "exception",
      ...emptyNormalized,
    };
  }
}
