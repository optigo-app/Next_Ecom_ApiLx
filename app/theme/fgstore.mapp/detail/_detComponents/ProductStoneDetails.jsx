"use client";
import React, { useState, useMemo } from "react";
import { Box, Typography, Collapse } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import { getStoneDetails } from "@/app/(core)/utils/product/stoneDetails";

const ACCENT = "var(--catalog-accent, #78266b)";
const DEEP = "var(--catalog-accent-deep, #59194f)";
const PALE = "var(--catalog-pale, #f6eef8)";
const LINE = "#eadcee";
const MUTED = "#8a7286";

export default function ProductStoneDetails({ diaList = [], csList = [], rd1 = [], rd2 = [], defaultArticleId, customizationDetail }) {
  const targetArticleId = customizationDetail?.ArticleId || defaultArticleId || rd1?.[0]?.ArticleId;

  const { dia, cs, solitaire } = useMemo(
    () => getStoneDetails({ diaList, csList, rd2, targetArticleId }),
    [diaList, csList, rd2, targetArticleId],
  );
  const color = cs.filter((e) => e?.D !== "MISC");
  const misc = cs.filter((e) => e?.D === "MISC");

  if (!dia.length && !solitaire.length && !color.length && !misc.length) return null;

  return (
    <Box sx={{ width: "100%", mt: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
      {dia.length > 0 && <StoneCard title="Diamond Details" list={dia} showSize />}
      {solitaire.length > 0 && <StoneCard title="Solitaire Details" list={solitaire} showSize />}
      {color.length > 0 && <StoneCard title="Color Stone Details" list={color} />}
      {misc.length > 0 && <StoneCard title="MISC Details" list={misc} unit="gm" />}
    </Box>
  );
}

const Pill = ({ children }) => (
  <Box sx={{ px: 1, py: "2px", borderRadius: "999px", bgcolor: "#fff", border: `1px solid ${LINE}`, color: DEEP, fontSize: 10.5, fontWeight: 700, lineHeight: 1.4, whiteSpace: "nowrap" }}>
    {children}
  </Box>
);

const StoneCard = ({ title, list, showSize = false, unit = "ct" }) => {
  const [open, setOpen] = useState(true);
  const pcs = list.reduce((a, i) => a + (Number(i?.M) || 0), 0);
  const wt = list.reduce((a, i) => a + (Number(i?.N) || 0), 0).toFixed(3);
  const cols = showSize ? "1.1fr 0.7fr 0.7fr 0.9fr 1.1fr" : "1.2fr 0.9fr 0.9fr 1.2fr";
  const heads = showSize ? ["Shape", "Clarity", "Color", "Size", "Pcs / Wt"] : ["Shape", "Clarity", "Color", "Pcs / Wt"];

  return (
    <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "16px", overflow: "hidden", bgcolor: "#fff" }}>
      <Box
        onClick={() => setOpen((p) => !p)}
        sx={{ px: 1.75, py: 1.25, bgcolor: PALE, display: "flex", alignItems: "center", gap: 1, cursor: "pointer", userSelect: "none" }}
      >
        <Box sx={{ width: 28, height: 28, borderRadius: "50%", bgcolor: "#fff", display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${LINE}`, flexShrink: 0 }}>
          <DiamondOutlinedIcon sx={{ fontSize: 16, color: ACCENT }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 12.5, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: DEEP, lineHeight: 1.2 }}>
            {title}
          </Typography>
          <Box sx={{ display: "flex", gap: 0.6, mt: 0.5 }}>
            <Pill>{pcs} Pcs</Pill>
            <Pill>{wt} {unit}</Pill>
          </Box>
        </Box>
        <ExpandMoreIcon sx={{ fontSize: 22, color: ACCENT, transition: "transform .2s", transform: open ? "rotate(180deg)" : "none" }} />
      </Box>

      <Collapse in={open}>
        <Box sx={{ px: 1.75, pb: 0.5 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: cols, gap: 0.5, py: 1, borderBottom: `1px solid ${LINE}` }}>
            {heads.map((h) => (
              <Typography key={h} sx={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED }}>
                {h}
              </Typography>
            ))}
          </Box>
          {list.map((v, i) => (
            <Box
              key={i}
              sx={{ display: "grid", gridTemplateColumns: cols, gap: 0.5, py: 1, alignItems: "center", borderBottom: i === list.length - 1 ? 0 : "1px dashed #f0e4f2" }}
            >
              <Typography sx={{ fontSize: 12.5, color: "#2b1727", fontWeight: 600 }}>{v?.F || "-"}</Typography>
              <Typography sx={{ fontSize: 12.5, color: "#2b1727" }}>{v?.H || "-"}</Typography>
              <Typography sx={{ fontSize: 12.5, color: "#2b1727" }}>{v?.J || "-"}</Typography>
              {showSize && <Typography sx={{ fontSize: 12.5, color: "#2b1727" }}>{v?.L || "-"}</Typography>}
              <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: DEEP }}>
                {`${v?.M || 0} / ${Number(v?.N || 0).toFixed(3)}`}
              </Typography>
            </Box>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
};
