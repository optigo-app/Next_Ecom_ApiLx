import { NextResponse } from "next/server";
import { getTenantDb } from "@/db/tenantManager";
import { getStoreInit } from "@/db/procedures/getStoreInit";
import { extractDomain } from "../commonController";
import { syncAllCatalogProducts } from "@/app/(core)/utils/sqlite/syncAllProducts";
import { syncMenusAndPackages } from "@/app/(core)/utils/sqlite/syncMenusAndPackages";
import { getDomainInfo } from "@/app/(core)/utils/getDomainInfo";
import { logger } from "@/db/logger";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch (_) {}

    const { searchParams } = new URL(request.url);
    const domainInfo = await getDomainInfo().catch(() => ({}));
    const targetDomain = extractDomain(request, body) || domainInfo?.hostname || "";
    const storeInit = getStoreInit(getTenantDb(targetDomain), { domain: targetDomain })?.Data?.rd?.[0];
    if (!storeInit) {
      return NextResponse.json({ success: false, error: "StoreInit not found for this domain." }, { status: 404 });
    }
    const force = body?.force === true || searchParams.get("force") === "true";

    logger.logApiRequest(request, { domain: targetDomain, category: "API_SYNC_ALL", body });

    const [productsResult, menuPkgResult] = await Promise.all([
      syncAllCatalogProducts(storeInit, targetDomain, force),
      syncMenusAndPackages({ domain: targetDomain, storeInit }),
    ]);

    const isSuccess = productsResult.success && menuPkgResult.success;

    return NextResponse.json(
      {
        success: isSuccess,
        domain: targetDomain,
        products: productsResult,
        packages: menuPkgResult.packages,
        menus: menuPkgResult.menus,
      },
      { status: isSuccess ? 200 : 207 }
    );
  } catch (error) {
    console.error("[API sync-all] Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  return POST(request);
}
