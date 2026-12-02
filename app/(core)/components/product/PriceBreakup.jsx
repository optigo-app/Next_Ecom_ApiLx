"use client";

import { Box, Skeleton } from "@mui/material";
import { CircleCheck } from "lucide-react";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';

export default function PriceBreakup({ breakup, currencyCode, loading }) {
  const { code, format } = useCurrency();
  const money = (amount) => [code || currencyCode, format(amount)].filter(Boolean).join(" ");
  if (loading) return <Skeleton variant="rounded" height={100} />;

  const amounts = (amount, original) => (
    <Box component="span" sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, flexWrap: "wrap", justifyContent: "flex-end", alignItems: { xs: "flex-end", sm: "baseline" }, columnGap: 1, textAlign: "right", fontWeight: 600 }}>
      {original !== null && original > amount && (
        <Box component="del" sx={{ color: "#747474", fontWeight: 400, fontSize: "0.9em", overflowWrap: "anywhere" }}>{money(original)}</Box>
      )}
      <Box component="span" sx={{ overflowWrap: "anywhere" }}>{money(amount)}</Box>
    </Box>
  );

  return (
    <Box component="dl" aria-label="Price breakup" sx={{ m: 0, p: { xs: 1.5, sm: 2 }, minWidth: 0, fontSize: { xs: "13px", sm: "14px" }, border: "1px solid #e7e7e7", borderRadius: 2 }}>
      {breakup.rows.map(({ label, amount, original }) => (
        <Box key={label} sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", alignItems: "baseline", columnGap: { xs: 1, sm: 2 }, py: 0.75 }}>
          <Box component="dt" sx={{ overflowWrap: "anywhere" }}>
            {label}
            {original > 0 && original > amount && (
              <Box component="span" sx={{ display: "inline-block", ml: { xs: 0, sm: 1 }, color: "#176b3b", fontSize: "12px", fontWeight: 600 }}>
                {Number(((original - amount) / original * 100).toFixed(2))}% off
              </Box>
            )}
          </Box>
          <Box component="dd" sx={{ m: 0 }}>{amounts(amount, original)}</Box>
        </Box>
      ))}
      {breakup.total !== null && (
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", columnGap: 1, borderTop: "1px solid #e7e7e7", mt: 1, pt: 1.5, fontWeight: 700 }}>
          <Box component="dt">Total</Box>
          <Box component="dd" sx={{ m: 0 }}>{amounts(breakup.total, breakup.original)}</Box>
        </Box>
      )}
      {breakup.savings > 0 && (
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 0.75, mt: 2, px: 1.5, py: 1.2, borderRadius: 2, border: "1px solid #b8db91", bgcolor: "#edfbdc", color: "#18852d", fontSize: { xs: "18px", sm: "22px" }, fontWeight: 700, textAlign: "center" }}>
          <Box component="dt" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <CheckCircleRoundedIcon size={26} aria-hidden="true" />
            You Save
          </Box>
          <Box component="dd" sx={{ m: 0, overflowWrap: "anywhere" }}>{money(breakup.savings)}</Box>
        </Box>
      )}
    </Box>
  );
}
