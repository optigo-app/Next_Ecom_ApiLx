import React from "react";
import { cookies } from "next/headers";
import { generatePageMetadata } from "@/app/(core)/utils/HeadMeta";
import { pages } from "@/app/(core)/utils/pages";
import HomeNew from "@/app/theme/fgstore.mapp/home/Home";
import { getStoreInit } from "@/app/(core)/utils/GlobalFunctions/GlobalFunctions";
import {
  getSqliteHomeBestseller,
  getSqliteHomeNewArrival,
  getSqliteHomeTrending,
  getSqliteHomeCategory,
} from "@/app/(core)/utils/sqlite/sqliteActions";
import { getWebContentManagement } from "@/app/(core)/hooks/webContentManagement/webContentManagement.server";
import { isB2BWebsite } from "@/app/(core)/utils/isB2B";
import { isHomeSectionEnabled } from "@/app/(core)/utils/storeFlags";

export const metadata = generatePageMetadata(pages["/"], "Sonasons");

const SonasonsHome = async ({ storeinit }) => {
  const storeData = storeinit || (await getStoreInit().catch(() => null));
  const cookieStore = await cookies();
  const canView = !isB2BWebsite(storeData) || Boolean(cookieStore.get("userLoginCookie")?.value);
  const domain = storeData?.domain;
  const load = (enabled, fn) => (canView && enabled ? fn({}, domain).catch(() => null) : null);

  const [bestsellerRes, newArrivalRes, trendingRes, categoryRes, webContentRes] = await Promise.all([
    load(isHomeSectionEnabled(storeData, "bestSeller"), getSqliteHomeBestseller),
    load(isHomeSectionEnabled(storeData, "newArrival"), getSqliteHomeNewArrival),
    load(isHomeSectionEnabled(storeData, "trending"), getSqliteHomeTrending),
    load(true, getSqliteHomeCategory),
    getWebContentManagement({ domain }).catch(() => null),
  ]);

  return (
    <HomeNew
      storeinit={storeData}
      initialBestSellers={bestsellerRes?.rd || []}
      initialNewArrivals={newArrivalRes?.rd || []}
      initialTrending={trendingRes?.rd || []}
      initialCategories={categoryRes?.rd || []}
      webContentRes={webContentRes || {}}
      showBestSeller={isHomeSectionEnabled(storeData, "bestSeller")}
      showNewArrival={isHomeSectionEnabled(storeData, "newArrival")}
      showTrending={isHomeSectionEnabled(storeData, "trending")}
    />
  );
};

export default SonasonsHome;
