"use client";

import { Box, Skeleton } from "@mui/material";
import ProductListSkeleton from "./ProductListSkeleton";
import styles from "../MobileCatalog.module.css";

export function ProductListingHeaderSkeleton() {
  return (
    <Box className={styles.catalogHeader} aria-hidden="true" sx={{ position: "sticky", top: 0, zIndex: 10, bgcolor: "#fff", borderBottom: "1px solid var(--catalog-line)", px: 1, py: 1.2 }}>
      <Box sx={{ height: 40, display: "flex", alignItems: "center", gap: 1 }}>
        <Skeleton variant="circular" width={28} height={28} />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="55%" height={20} />
          <Skeleton width="30%" height={14} />
        </Box>
        <Skeleton variant="circular" width={36} height={36} />
      </Box>
    </Box>
  );
}

export function CatalogToolsSkeleton() {
  return (
    <Box aria-hidden="true" sx={{ position: "fixed", zIndex: 1000, left: "50%", transform: "translateX(-50%)", bottom: "calc(14px + env(safe-area-inset-bottom))", width: "min(390px, calc(100% - 24px))", display: "flex", borderRadius: "16px", border: "1px solid #eee7dd", bgcolor: "rgba(255,255,255,0.92)", boxShadow: "0 8px 26px rgba(67,32,57,0.10)", pointerEvents: "none" }}>
      {[0, 1, 2].map((index) => (
        <Box key={index} sx={{ flex: 1, minHeight: 56, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "3px", borderLeft: index ? "1px solid #eee7dd" : "none" }}>
          <Skeleton variant="rounded" width={18} height={18} />
          <Skeleton width={48} height={14} />
        </Box>
      ))}
    </Box>
  );
}

export default function ProductPageSkeleton({ ImageView = false }) {
  return (
    <Box aria-busy="true" aria-label="Loading product catalog">
      <ProductListingHeaderSkeleton />
      <main className={styles.catalog}>
        <ProductListSkeleton ImageView={ImageView} />
      </main>
      <CatalogToolsSkeleton />
    </Box>
  );
}
