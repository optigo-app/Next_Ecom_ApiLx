"use client";
import React from "react";
import { Box, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";

const ACCENT = "#78266b";
const DEEP = "#59194f";
const INK = "#2b1727";
const MUTED = "#8a7286";
const NOT_FOUND = "/image-not-found.jpg";

const hideScroll = {
  "&::-webkit-scrollbar": { display: "none" },
  scrollbarWidth: "none",
  msOverflowStyle: "none",
};

const Img = ({ src, alt, sx }) => (
  <Box
    component="img"
    src={src}
    alt={alt}
    loading="lazy"
    onError={(e) => {
      e.currentTarget.onerror = null;
      e.currentTarget.src = NOT_FOUND;
    }}
    sx={{ width: "100%", height: "100%", display: "block", objectFit: "cover", ...sx }}
  />
);

const useMoney = () => {
  const { symbol } = useCurrency();
  return symbol || "INR";
};

const Badge = ({ label, sx }) => (
  <Box
    sx={{
      position: "absolute",
      top: 10,
      left: 10,
      px: 1.1,
      py: "3px",
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: 0.6,
      textTransform: "uppercase",
      borderRadius: "999px",
      lineHeight: 1.3,
      ...sx,
    }}
  >
    {label}
  </Box>
);

const SectionHead = ({ eyebrow, title, titleSx, actionLabel, onAction, dark = false }) => (
  <Box sx={{ px: 2, mb: 2, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 1 }}>
    <Box sx={{ minWidth: 0 }}>
      {eyebrow && (
        <Typography sx={{ fontSize: 10, letterSpacing: 2.4, fontWeight: 700, color: dark ? "rgba(255,255,255,0.7)" : ACCENT, mb: 0.4 }}>
          {eyebrow}
        </Typography>
      )}
      <Typography
        sx={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: 22,
          lineHeight: 1.15,
          color: dark ? "#fff" : INK,
          ...titleSx,
        }}
      >
        {title}
      </Typography>
    </Box>
    <Box
      onClick={onAction}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.4,
        flexShrink: 0,
        cursor: "pointer",
        color: dark ? "#fff" : ACCENT,
        fontSize: 12.5,
        fontWeight: 600,
        pb: "2px",
      }}
    >
      {actionLabel}
      <ArrowForwardIcon sx={{ fontSize: 15 }} />
    </Box>
  </Box>
);

/** BEST SELLERS: soft gradient panel, centered title, 2-column grid, "View All" link */
export const PanelVariant = ({ title, subtitle, items, price, onItem, onViewMore }) => {
  const sym = useMoney();
  return (
    <Box
      sx={{
        m: 1.5,
        p: 1.5,
        pb: 2.25,
        borderRadius: "24px",
        background: "linear-gradient(180deg,#f8e1ef 0%,#eed3e2 55%,#dcb4cd 100%)",
      }}
    >
      <Box sx={{ textAlign: "center", pt: 1.5, pb: 1.75 }}>
        <Typography sx={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 25, color: "#a02e6a", lineHeight: 1.15 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ fontStyle: "italic", fontSize: 12, color: "#a02e6a", mt: 0.5 }}>{subtitle}</Typography>
        )}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.25 }}>
        {items.slice(0, 4).map((p, i) => (
          <Box
            key={p.designno || i}
            onClick={() => onItem(p, i)}
            sx={{
              bgcolor: "#fff",
              borderRadius: "14px",
              overflow: "hidden",
              cursor: "pointer",
              position: "relative",
              boxShadow: "0 2px 8px rgba(89,25,79,0.06)",
            }}
          >
            <Box sx={{ aspectRatio: "1 / 1" }}>
              <Img src={p.validatedImageURL} alt={p.designno} />
            </Box>
            <Badge label="Best Seller" sx={{ bgcolor: "rgba(255,255,255,0.92)", color: DEEP }} />
            <Box sx={{ px: 1.25, pt: 0.9, pb: 1.1 }}>
              <Typography sx={{ fontWeight: 800, fontSize: 13.5, color: INK, lineHeight: 1.2 }}>
                {sym} {price(p)}
              </Typography>
              <Typography noWrap sx={{ fontSize: 11, color: MUTED, mt: 0.25 }}>
                {p.designno}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
      <Box sx={{ textAlign: "center", mt: 2 }}>
        <Typography
          onClick={onViewMore}
          sx={{ display: "inline-block", fontSize: 13, fontWeight: 600, color: "#3b1a35", cursor: "pointer", borderBottom: "1px dotted #3b1a35" }}
        >
          View All Designs
        </Typography>
      </Box>
    </Box>
  );
};

/** TRENDING: light lavender band, ranked horizontal tiles */
export const BandVariant = ({ title, items, price, onItem, onViewMore }) => {
  const sym = useMoney();
  return (
    <Box
      sx={{
        mx: 1.5,
        my: 1.5,
        py: 2,
        borderRadius: "24px",
        background: "linear-gradient(170deg,#f2e7f4 0%,#e6d3ea 100%)",
      }}
    >
      <SectionHead
        eyebrow="MOST WANTED"
        title={title}
        actionLabel="See all"
        onAction={onViewMore}
        titleSx={{ fontSize: 24 }}
      />
      <Box sx={{
        display: "grid",
        gridAutoFlow: "column",
        gridAutoColumns: "calc((100% - 48px) / 2)",
        gap: 1.5,
        overflowX: "auto",
        scrollSnapType: "x proximity",
        scrollPaddingInline: "16px",
        px: 2,
        pb: 0.5,
        ...hideScroll,
      }}>
        {items.map((p, i) => (
          <Box
            key={p.designno || i}
            onClick={() => onItem(p, i)}
            sx={{
              minWidth: 0,
              scrollSnapAlign: "start",
              bgcolor: "#fff",
              borderRadius: "16px",
              overflow: "hidden",
              position: "relative",
              cursor: "pointer",
              flexShrink: 0,
              boxShadow: "0 4px 14px rgba(89,25,79,0.10)",
            }}
          >
            <Box sx={{ aspectRatio: "1 / 1", overflow: "hidden" }}>
              <Img src={p.validatedImageURL} alt={p.designno} />
            </Box>
            <Box
              sx={{
                position: "absolute",
                top: 10,
                left: 10,
                width: 26,
                height: 26,
                borderRadius: "50%",
                bgcolor: "#fff",
                color: DEEP,
                fontSize: 12,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              }}
            >
              {i + 1}
            </Box>
            <Box sx={{ px: 1.25, pt: 0.9, pb: 1.1 }}>
              <Typography noWrap sx={{ fontSize: 11, color: MUTED }}>{p.designno}</Typography>
              <Typography sx={{ fontWeight: 800, fontSize: 13.5, color: DEEP, mt: 0.25 }}>
                {sym} {price(p)}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

/** NEW ARRIVALS: light blush background, big hero card + scrolling square tiles */
export const ShowcaseVariant = ({ title, items, price, onItem, onViewMore }) => {
  const sym = useMoney();
  const [hero, ...rest] = items;
  return (
    <Box sx={{ bgcolor: "#faf3f6", py: 2.5, my: 1 }}>
      <SectionHead eyebrow="JUST IN" title={title} actionLabel="See all" onAction={onViewMore} />
      {hero && (
        <Box
          onClick={() => onItem(hero, 0)}
          sx={{
            mx: 2,
            mb: 2,
            borderRadius: "20px",
            overflow: "hidden",
            position: "relative",
            cursor: "pointer",
            bgcolor: "#fff",
            boxShadow: "0 10px 24px rgba(89,25,79,0.12)",
          }}
        >
          <Box sx={{ aspectRatio: "4 / 3.4" }}>
            <Img src={hero.validatedImageURL} alt={hero.designno} />
          </Box>
          <Badge label="New" sx={{ bgcolor: ACCENT, color: "#fff", top: 12, left: 12, px: 1.5, py: "4px", fontSize: 11 }} />
          <Box sx={{ px: 1.75, py: 1.4, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontWeight: 700, fontSize: 14, color: INK }}>
                {hero.designno}
              </Typography>
              <Typography noWrap sx={{ fontSize: 11.5, color: MUTED, mt: 0.2 }}>
                {hero.TitleLine ? formatTitleLine(hero.TitleLine) : "Latest piece"}
              </Typography>
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 15, color: DEEP, whiteSpace: "nowrap" }}>
              {sym} {price(hero)}
            </Typography>
          </Box>
        </Box>
      )}
      <Box sx={{ display: "flex", gap: 1.25, overflowX: "auto", px: 2, pb: 0.5, ...hideScroll }}>
        {rest.map((p, i) => (
          <Box
            key={p.designno || i}
            onClick={() => onItem(p, i + 1)}
            sx={{ minWidth: 124, maxWidth: 124, flexShrink: 0, cursor: "pointer", textAlign: "center" }}
          >
            <Box sx={{ aspectRatio: "1 / 1", borderRadius: "14px", overflow: "hidden", bgcolor: "#fff", boxShadow: "0 4px 12px rgba(89,25,79,0.08)" }}>
              <Img src={p.validatedImageURL} alt={p.designno} />
            </Box>
            <Typography noWrap sx={{ mt: 0.8, fontSize: 11, color: MUTED }}>{p.designno}</Typography>
            <Typography sx={{ fontWeight: 800, fontSize: 12.5, color: DEEP, mt: 0.15 }}>
              {sym} {price(p)}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
