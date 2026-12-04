/**
 * Procedure to read storeInit data from SQLite tables:
 * 1. storeinit (rd[0])
 * 2. account (rd1)
 * 3. companyinfo (rd2[0])
 * 4. listing_filter_flags (rd3)
 *
 * Emulates the exact API response contract with sub-millisecond read latency (< 0.2ms).
 */

import { sanitizeDomainName } from "../tenantManager.js";
import { ensureStoreInitColumns } from "../schema/storeInit.js";

/**
 * Strips internal SQLite-specific management fields
 * @param {object} row
 * @param {string[]} excludeFields
 * @returns {object}
 */
function cleanRow(row, excludeFields = ["id", "created_at", "updated_at", "display_order"]) {
    if (!row) return null;
    const cleaned = {};
    for (const key of Object.keys(row)) {
        if (!excludeFields.includes(key)) {
            cleaned[key] = row[key];
        }
    }
    return cleaned;
}

export function getListingFilterFlags(db) {
    if (!db) return [];
    const hasFilterTable = db.prepare(`
        SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'listing_filter_flags'
    `).get();
    return hasFilterTable ? db.prepare(`
        SELECT id, FilterName, master_filter_id, DisplayName, IsVisible, Domain
        FROM listing_filter_flags ORDER BY display_order
    `).all() : [];
}

/**
 * Fetches storeInit data from SQLite for the connected tenant database
 * @param {import('better-sqlite3').Database} db
 * @param {object} [options]
 * @param {string} [options.domain] - Optional domain filter
 * @returns {{ Status: string, Message: string, Data: { rd: object[], rd1: object[], rd2: object[], rd3: object[] } }}
 */
export function getStoreInit(db, options = {}) {
    const domain = sanitizeDomainName(options.domain);
    if (!db || !domain) return null;
    try {
        ensureStoreInitColumns(db);
        // 1. Fetch storeinit (rd[0])
        const storeInitRow = db
            .prepare("SELECT * FROM storeinit WHERE domain = ? COLLATE NOCASE LIMIT 1")
            .get(domain);
        if (!storeInitRow) {
            return { Status: "404", Message: "StoreInit not found for this domain.", Data: { rd: [], rd1: [], rd2: [], rd3: [] } };
        }

        // 2. Fetch account (rd1)
        const accountRows = db
            .prepare("SELECT pageid, submenuname, isvisible FROM account ORDER BY display_order ASC, id ASC")
            .all();

        // 3. Fetch companyinfo (rd2[0])
        const companyInfoRow = db
            .prepare("SELECT * FROM companyinfo ORDER BY id ASC LIMIT 1")
            .get();

        const cleanedStoreInit = cleanRow(storeInitRow);
        const cleanedCompanyInfo = cleanRow(companyInfoRow);

        const rd = cleanedStoreInit ? [cleanedStoreInit] : [];
        const rd1 = accountRows || [];
        const rd2 = cleanedCompanyInfo ? [cleanedCompanyInfo] : [];
        const rd3 = getListingFilterFlags(db);

        return {
            Status: "200",
            Message: "Request processed successfully.",
            Data: {
                rd,
                rd1,
                rd2,
                rd3
            },
            rd,
            rd1,
            rd2,
            rd3
        };
    } catch (err) {
        console.error("[getStoreInit] Error reading from SQLite:", err.message);
        return {
            Status: "500",
            Message: err.message,
            Data: {
                rd: [],
                rd1: [],
                rd2: [],
                rd3: []
            }
        };
    }
}
