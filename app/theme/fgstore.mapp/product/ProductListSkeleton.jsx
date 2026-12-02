"use client";
import { Box, Skeleton } from "@mui/material";
import styles from "../MobileCatalog.module.css";

const ProductListSkeleton = ({ count = 6, ImageView = false }) => {
  return (
    <div className={`${styles.catalogGrid} ${ImageView ? styles.catalogGridWide : ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <Box key={index} sx={{ overflow: "hidden", border: "1px solid #eee7dd", borderRadius: "6px 6px 16px 16px", bgcolor: "#fff" }}>
          <Skeleton
            variant="rectangular"
            width="100%"
            animation="wave"
            sx={{ height: "auto", aspectRatio: "1", bgcolor: "#f1ece6" }}
          />
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, p: "9px 10px 11px" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Skeleton width="58%" height={24} />
              <Skeleton variant="circular" width={18} height={18} />
            </Box>
            <Skeleton width="85%" height={20} />
            <Skeleton width="65%" height={16} />
            <Skeleton width="75%" height={16} />
            <Skeleton
              variant="rounded"
              width="100%"
              height={40}
              animation="wave"
              sx={{ mt: 1, borderRadius: "7px" }}
            />
          </Box>
        </Box>
      ))}
    </div>
  );
};

export default ProductListSkeleton;
