"use client";

import { Box, Skeleton } from "@mui/material";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { getDetailPriceAmounts } from "@/app/(core)/utils/product/detailPrice";

export default function DetailPrice({ activeArticle, singleProd, singleProd1, displayArticle, currencyCode, loading, compact = false, sx }) {
  const { format, code } = useCurrency();
  const { selling, original, discounted } = getDetailPriceAmounts({ activeArticle, singleProd, singleProd1, displayArticle });
  if (loading) return <Skeleton variant="rounded" width={140} height={30} />;
  if (selling === null) return null;
  const currency = code || currencyCode;
  return (
    <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 1, color: "#1a1a1a", ...sx }}>
      <Box component="span" sx={{ fontWeight: 700, fontSize: compact ? "16px" : { xs: "22px", sm: "24px" }, overflowWrap: "anywhere" }}>{currency} {format(selling)}</Box>
      {discounted && (
        <Box component="del" sx={{ color: "#777", fontWeight: 400, fontSize: compact ? "12px" : "14px" }}>
          {currency} {format(original)}
        </Box>
      )}
    </Box>
  );
}
