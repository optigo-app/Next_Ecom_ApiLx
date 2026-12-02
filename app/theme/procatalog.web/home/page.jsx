import React, { Suspense } from "react";
import { getStoreInit } from "@/app/(core)/utils/GlobalFunctions/GlobalFunctions";
import { generatePageMetadata } from "@/app/(core)/utils/HeadMeta";
import { pages } from "@/app/(core)/utils/pages";
import { Box, CircularProgress } from "@mui/material";
import TopSection from "./TopSection";
import CategoryAlbumGrid from "./CategoryAlbumGrid";
import ExclusiveAlbumOverlay from "./ExclusiveAlbumOverlay";
import { getSqliteHomeCategory } from "@/app/(core)/utils/sqlite/sqliteActions";
import AlbumSection from "./AlbumSection";
import "./home.theme.css";

export const metadata = generatePageMetadata(pages["/"], "Sonasons");

const SonasonsHome = async (props) => {
  const searchParams = await props.searchParams;
  const isExclusive = searchParams && (
    searchParams["exclusive-album"] !== undefined ||
    searchParams.randomNo ||
    searchParams.RandomNo
  );

  const storeData = await getStoreInit();

  let initialCategories = [];
  if (!isExclusive) {
    const [categoryRes] = await Promise.all([
      getSqliteHomeCategory({}, storeData?.domain).catch(() => null),
    ]);
    initialCategories = categoryRes?.rd || [];
  }

  return (
    <Box
      className="home-root"
      data-exclusive-album={isExclusive ? "true" : undefined}
      sx={{
        width: "100%",
        height: "100%",
        minHeight: "100vh",
        mt: 0,
      }}
    >
      {isExclusive ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--hm-surface, #fff)' }}>
          <CircularProgress size={40} sx={{ color: 'var(--hm-text, #0f172a)' }} />
        </Box>
      ) : (
        <>
          <TopSection initialBanner={storeData?.ProCatLogbanner} />
          <AlbumSection />
          <CategoryAlbumGrid
            initialCategories={initialCategories}
            storeInit={storeData}
          />
        </>
      )}

      {/* Exclusive Album Overlay triggered when ?exclusive-album&customerid=... is detected */}
      <Suspense fallback={null}>
        <ExclusiveAlbumOverlay initialDomain={storeData?.domain || (process.env.NODE_ENV !== "production" ? "beluxjewel.web" : "")} />
      </Suspense>
    </Box>
  );
};

export default SonasonsHome;
