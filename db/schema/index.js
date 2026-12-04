/**
 * Multi-Tenant SQLite Database Schema Registry
 * Modularly combines individual table schemas into a unified, scalable catalog.
 */

import { ensurePolicyCategoriesTable } from "./policyCategories.js";
import { PRAGMAS_SQL } from "./pragmas.js";
import { DESIGNS_TABLE_SQL } from "./designs.js";
import { SYNC_LOGS_TABLE_SQL } from "./syncLogs.js";
import { STORE_INIT_TABLE_SQL, ensureStoreInitColumns } from "./storeInit.js";
import { ACCOUNT_TABLE_SQL } from "./account.js";
import { COMPANY_INFO_TABLE_SQL } from "./companyInfo.js";
import { LISTING_FILTER_FLAGS_TABLE_SQL } from "./listingFilterFlags.js";
import { MENUS_TABLE_SQL } from "./menus.js";
import { PACKAGEMASTER_TABLE_SQL } from "./packagemaster.js";
import { RECENTLY_VIEWED_TABLE_SQL } from "./recentlyViewed.js";
import { ALBUMS_TABLE_SQL, ensureAlbumsTable } from "./albums.js";
import { WEBSITE_CONTENT_TABLE_SQL, ensureWebsiteContentTable } from "./websiteContent.js";
import { WEBSITE_COLOR_TABLE_SQL, ensureWebsiteColorTable } from "./websiteColor.js";
import { METAL_DENSITY_TABLE_SQL, ensureMetalDensityTable } from "./metalDensity.js";
import { METAL_TYPE_MASTER_TABLE_SQL, ensureMetalTypeMasterTable } from "./metalTypeMaster.js";
import { ensureDesignTableColumns } from "./dynamicDesigns.js";
import {
    ARTICLE_INFO_PREFIX,
    ARTICLE_MATERIAL_PREFIX,
    ARTICLE_TABLE_PREFIX,
    getDynamicArticleTableName,
    getDynamicArticleMaterialTableName,
    ensureDynamicArticleTable,
    ensureDynamicArticleMaterialTable,
    resolveArticleTableName,
    resolveArticleMaterialTableName,
} from "./dynamicArticles.js";
import {
    STOCK_LIST_PREFIX,
    STOCK_LIST_BASE_TABLE_SQL,
    getDynamicStockListTableName,
    ensureDynamicStockListTable,
} from "./dynamicStockList.js";



// Export individual modular table schemas
export {
    PRAGMAS_SQL,
    DESIGNS_TABLE_SQL,
    SYNC_LOGS_TABLE_SQL,
    STORE_INIT_TABLE_SQL,
    ensureStoreInitColumns,
    ACCOUNT_TABLE_SQL,
    COMPANY_INFO_TABLE_SQL,
    LISTING_FILTER_FLAGS_TABLE_SQL,
    MENUS_TABLE_SQL,
    PACKAGEMASTER_TABLE_SQL,
    RECENTLY_VIEWED_TABLE_SQL,
    ALBUMS_TABLE_SQL,
    ensureAlbumsTable,
    WEBSITE_CONTENT_TABLE_SQL,
    ensureWebsiteContentTable,
    WEBSITE_COLOR_TABLE_SQL,
    METAL_DENSITY_TABLE_SQL,
    METAL_TYPE_MASTER_TABLE_SQL,
    ensureWebsiteColorTable,
    ensureMetalDensityTable,
    ensureMetalTypeMasterTable,
    ARTICLE_INFO_PREFIX,
    ARTICLE_MATERIAL_PREFIX,
    ARTICLE_TABLE_PREFIX,
    getDynamicArticleTableName,
    getDynamicArticleMaterialTableName,
    ensureDynamicArticleTable,
    ensureDynamicArticleMaterialTable,
    resolveArticleTableName,
    resolveArticleMaterialTableName,
    STOCK_LIST_PREFIX,
    STOCK_LIST_BASE_TABLE_SQL,
    getDynamicStockListTableName,
    ensureDynamicStockListTable,
};

// Unified DDL across all multi-tenant tables
export const SCHEMA_SQL = [
    PRAGMAS_SQL,
    SYNC_LOGS_TABLE_SQL,
    STORE_INIT_TABLE_SQL,
    ACCOUNT_TABLE_SQL,
    COMPANY_INFO_TABLE_SQL,
    LISTING_FILTER_FLAGS_TABLE_SQL,
    MENUS_TABLE_SQL,
    PACKAGEMASTER_TABLE_SQL,
    RECENTLY_VIEWED_TABLE_SQL,
    ALBUMS_TABLE_SQL,
    WEBSITE_CONTENT_TABLE_SQL,
    WEBSITE_COLOR_TABLE_SQL,
    METAL_DENSITY_TABLE_SQL,
    METAL_TYPE_MASTER_TABLE_SQL,
].join("\n\n");

/**
 * Truncates all data from all tables in a given database
 * @param {import('better-sqlite3').Database} db
 */
export function truncateAllData(db) {
    try {
        const optionalTables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('designs', 'listing_filter_flags')").all();
        for (const { name } of optionalTables) db.exec(`DELETE FROM "${name}";`);
        db.exec(`
            DELETE FROM sync_logs;
            DELETE FROM storeinit;
            DELETE FROM account;
            DELETE FROM companyinfo;
            DELETE FROM menus;
            DELETE FROM packagemaster;
            DELETE FROM albums;
            DELETE FROM website_content;
            DELETE FROM website_color;
            DELETE FROM metal_density;
            DELETE FROM metal_type_master;
            DELETE FROM sqlite_sequence WHERE name IN ('sync_logs', 'storeinit', 'account', 'companyinfo', 'menus', 'packagemaster', 'albums', 'website_content', 'website_color');
        `);
        db.pragma("wal_checkpoint(TRUNCATE)");
        return true;
    } catch (err) {
        console.error("[truncateAllData] Error truncating tables:", err.message);
        return false;
    }
}

/**
 * Initializes the database schema and performs safe migration and index alignment
 * @param {import('better-sqlite3').Database} db
 * @param {string} domain
 * @param {object} [themeInfo]
 */
export function initSchema(db, domain, themeInfo = {}) {
    try {
        const pkgExists = db
            .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='packagemaster'")
            .get();
        if (pkgExists) {
            const pkgCols = db.prepare("PRAGMA table_info(packagemaster)").all().map((c) => c.name);
            if (!pkgCols.includes("updated_at")) {
                db.exec("DROP TABLE IF EXISTS packagemaster;");
            }
        }
    } catch (migErr) {
        console.warn("[initSchema] Pre-migration check warning:", migErr.message);
    }

    db.exec(SCHEMA_SQL);
    ensureStoreInitColumns(db);
    ensurePolicyCategoriesTable(db);
    ensureAlbumsTable(db);
    ensureWebsiteContentTable(db);
    ensureWebsiteColorTable(db);
    ensureMetalDensityTable(db);
    ensureMetalTypeMasterTable(db);

    try {
        const allDesignTables = db
            .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'design%' AND name <> 'designs'")
            .all();
        for (const tbl of allDesignTables) {
            ensureDesignTableColumns(db, tbl.name);
        }
    } catch (_) {}
}

export { ensureDesignTableColumns };
export default initSchema;
