/**
 * Procedure to clear StoreInit configuration and its related tables in SQLite.
 * Automatically flushes WAL to disk.
 * 
 * @param {import('better-sqlite3').Database} db
 * @param {object} [options={}]
 * @returns {{ success: boolean, message: string }}
 */
import { LISTING_FILTER_FLAGS_TABLE_SQL } from "../schema/listingFilterFlags.js";

export function deleteStoreInit(db, options = {}) {
    db.transaction(() => {
        db.exec(LISTING_FILTER_FLAGS_TABLE_SQL);
        db.exec(`
            DELETE FROM storeinit;
            DELETE FROM account;
            DELETE FROM companyinfo;
            DELETE FROM listing_filter_flags;
        `);
        try {
            db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('storeinit', 'account', 'companyinfo')").run();
        } catch (_) {}
    })();

    try {
        db.pragma("wal_checkpoint(TRUNCATE)");
    } catch (_) {}

    return {
        success: true,
        message: "Successfully cleared StoreInit configuration and listing filter flags.",
    };
}

export default deleteStoreInit;
