import { syncDynamicPolicyProducts } from "./syncDynamicProducts.js";

const lastSyncMap = new Map();
const SYNC_THROTTLE_MS = 30 * 60 * 1000;

export async function syncAllCatalogProducts(storeInit, domain, force = false) {
  if (!force && Date.now() - (lastSyncMap.get(domain) ?? 0) < SYNC_THROTTLE_MS) {
    return { success: true, throttled: true, totalReceived: 0, insertedCount: 0, updatedCount: 0 };
  }

  const result = await syncDynamicPolicyProducts({ domain, Config: [{}], storeInit });
  const table = result.syncedTables?.[0];
  if (!result.success) {
    return { success: false, totalReceived: 0, insertedCount: 0, updatedCount: 0, error: table?.error || result.error };
  }

  lastSyncMap.set(domain, Date.now());
  return table;
}
