"use client";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import React, { useState, useMemo, useEffect } from "react";
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Button,
  Divider,
  Chip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DiamondIcon from "@mui/icons-material/Diamond";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { useProductStock } from "@/app/(core)/hooks/useProductStock";
import { resolveProductStockStatus } from "@/app/(core)/utils/product/stockUtils";
import { selectCustomizationArticle } from "@/app/(core)/utils/product/articleSelection";

// ── Brand design tokens ─────────────────────────────────────────────────────
const colors = {
  primary: "var(--catalog-accent, #0B2F83)",
  accentLight: "var(--catalog-pale, #F0F4FC)",
  textDark: "var(--catalog-ink, #102A43)",
  textMuted: "var(--catalog-muted, #627D98)",
  alertRed: "#D32F2F",
  borderLight: "var(--catalog-line, #D9E2EC)",
  btnHover: "var(--catalog-accent-deep, #082360)",
};

// Metal color → visual swatch
const METAL_SWATCH = {
  Yellow: "linear-gradient(135deg, #f5d060 0%, #e8a900 100%)",
  White: "linear-gradient(135deg, #f0f0f0 0%, #c8c8c8 100%)",
  Rose: "linear-gradient(135deg, #f2b8b8 0%, #c97878 100%)",
  "Rose Gold": "linear-gradient(135deg, #f2b8b8 0%, #c97878 100%)",
  Pink: "linear-gradient(135deg, #f2b8b8 0%, #e57373 100%)",
};

// Quality badge colors
const QUALITY_COLOR_MAP = {
  PD: "#9c7b4e",
  IJ: "#1e5fa8",
  FG: "#2e7d32",
  EF: "#6a1b9a",
};

// ── Sub-components ───────────────────────────────────────────────────────────

const SectionLabel = ({ children }) => (
  <Typography
    sx={{
      fontWeight: 700,
      fontSize: "11px",
      color: colors.textMuted,
      textTransform: "uppercase",
      letterSpacing: "0.1em",
      mb: 1.5,
    }}
  >
    {children}
  </Typography>
);

const compactBox = (isSelected) => ({
  cursor: 'pointer',
  border: `1.5px solid ${isSelected ? colors.primary : colors.borderLight}`,
  backgroundColor: isSelected ? colors.accentLight : '#fff',
  borderRadius: '10px',
  position: 'relative',
  transition: 'all 0.15s ease',
  boxShadow: 'none',
  minWidth: 0,
});

const stockColor = (label) =>
  label === 'In Stock' ? '#2e7d32' : label === 'In Memo' ? '#ed6c02' : colors.textMuted;

const CompactCheck = () => (
  <CheckCircleIcon sx={{ position: 'absolute', top: -6, right: -6, fontSize: '16px', color: colors.primary, bgcolor: '#fff', borderRadius: '50%' }} />
);

const MetalCard = ({ combo, isSelected, onClick, compact }) => {
  if (compact) {
    const sw = METAL_SWATCH[combo.MetalColor] || 'linear-gradient(135deg,#ccc,#999)';
    return (
      <Box onClick={onClick} sx={{ ...compactBox(isSelected), px: 1.1, py: 0.9, display: 'flex', alignItems: 'center', gap: 0.9 }}>
        {isSelected && <CompactCheck />}
        <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: sw, border: '1px solid rgba(0,0,0,0.15)', flexShrink: 0 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 700, fontSize: '11.5px', lineHeight: 1.2, textTransform: 'uppercase', color: isSelected ? colors.primary : colors.textDark }}>
            {combo.MetalType}
          </Typography>
          <Typography noWrap sx={{ fontSize: '10px', lineHeight: 1.25, color: colors.textMuted }}>
            {combo.MetalColor}
            <Box component='span' sx={{ color: stockColor(combo.inStockLabel), fontWeight: 600 }}>
              {' · '}{combo.inStockLabel || 'Made to Order'}
            </Box>
          </Typography>
        </Box>
      </Box>
    );
  }
  const swatch =
    METAL_SWATCH[combo.MetalColor] || "linear-gradient(135deg,#ccc,#999)";
  const availabilityColor = combo.inStockLabel === "In Stock"
    ? "#2e7d32"
    : combo.inStockLabel === "In Memo"
      ? "#ed6c02"
      : colors.textMuted;
  return (
    <Box
      onClick={onClick}
      sx={{
        cursor: "pointer",
        border: `2px solid ${isSelected ? colors.primary : colors.borderLight}`,
        backgroundColor: isSelected ? colors.accentLight : "#fff",
        borderRadius: "14px",
        px: 1.1,
        py: 1,
        minHeight: 88,
        minWidth: 0,
        display: "grid",
        gridTemplateColumns: "14px minmax(0, 1fr)",
        gridTemplateRows: "18px 15px minmax(20px, auto)",
        alignContent: "center",
        columnGap: 0.75,
        rowGap: 0.25,
        position: "relative",
        transition: "all 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: isSelected
          ? "0 0 0 3px rgba(11,47,131,0.14), 0 4px 18px rgba(11,47,131,0.1)"
          : "0 1px 4px rgba(0,0,0,0.06)",
        "&:hover": {
          borderColor: colors.primary,
          boxShadow: "0 4px 18px rgba(11,47,131,0.12)",
          transform: "translateY(-1px)",
        },
      }}
    >
      {isSelected && (
        <CheckCircleIcon
          sx={{
            position: "absolute",
            top: -8,
            right: -8,
            fontSize: "18px",
            color: colors.primary,
            bgcolor: "#fff",
            borderRadius: "50%",
            zIndex: 1,
          }}
        />
      )}
      {/* Metal swatch circle */}
      <Box
        sx={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          background: swatch,
          border: "1.5px solid rgba(0,0,0,0.12)",
          flexShrink: 0,
          boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
        }}
      />
      <Typography
        sx={{
          fontWeight: 700,
          fontSize: "10.5px",
          color: isSelected ? colors.primary : colors.textDark,
          textTransform: "uppercase",
          letterSpacing: "0.025em",
          lineHeight: 1.2,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {combo.MetalType}
      </Typography>
      <Box
        sx={{
          gridColumn: "1 / -1",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          pl: 2.6,
        }}
      >
        <Typography
          sx={{
            fontSize: "9px",
            color: colors.textMuted,
            fontWeight: 500,
            lineHeight: 1.1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {combo.MetalColor}
        </Typography>
      </Box>
      <Box
        sx={{
          gridColumn: "1 / -1",
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 0.35,
          pl: 2.6,
        }}
      >
        <Typography
          sx={{
            fontSize: "10px",
            fontWeight: 700,
            color: availabilityColor,
            lineHeight: 1.1,
            minWidth: 0,
            maxWidth: 40,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            overflow: "hidden",
          }}
        >
          {combo.inStockLabel || "Made to Order"}
        </Typography>
        {combo.variantCount > 1 && (
          <Box
            sx={{
              px: 0.4,
              py: 0.4,
              borderRadius: "999px",
              bgcolor: isSelected ? "#dce7ff" : "#f1f4f8",
              color: colors.primary,
              fontSize: "12px",
              fontWeight: 700,
              lineHeight: 1,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            +{combo.variantCount - 1}
          </Box>
        )}
      </Box>
    </Box>
  );
};

const SizePill = ({ sizeObj, isSelected, onClick, compact }) => {
  if (compact)
    return (
      <Box onClick={onClick} sx={{ ...compactBox(isSelected), minWidth: 52, px: 1.4, py: 0.7, textAlign: 'center' }}>
        <Typography sx={{ fontWeight: 700, fontSize: '13px', lineHeight: 1.2, color: isSelected ? colors.primary : colors.textDark }}>{sizeObj.size}</Typography>
        <Typography sx={{ fontSize: '9px', fontWeight: 600, lineHeight: 1.2, color: stockColor(sizeObj.inStockLabel) }}>{sizeObj.inStockLabel || 'Made to Order'}</Typography>
      </Box>
    );
  const availabilityColor = sizeObj.inStockLabel === "In Stock"
    ? "#2e7d32"
    : sizeObj.inStockLabel === "In Memo"
      ? "#ed6c02"
      : colors.textMuted;

  return (
    <Box
      onClick={onClick}
      sx={{
        cursor: "pointer",
        minWidth: 60,
        px: 2,
        py: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "10px",
        border: `2px solid ${isSelected ? colors.primary : colors.borderLight}`,
        backgroundColor: isSelected ? colors.accentLight : "#fff",
        transition: "all 0.15s ease",
        boxShadow: isSelected
          ? "0 0 0 3px rgba(11,47,131,0.12)"
          : "0 1px 4px rgba(0,0,0,0.05)",
        "&:hover": { borderColor: colors.primary, transform: "translateY(-1px)" },
      }}
    >
      <Typography
        sx={{
          fontWeight: 700,
          fontSize: "14px",
          color: isSelected ? colors.primary : colors.textDark,
          lineHeight: 1.2,
        }}
      >
        {sizeObj.size}
      </Typography>
      <Typography
        sx={{
          fontSize: "9.5px",
          fontWeight: 600,
          color: availabilityColor,
          lineHeight: 1.3,
          mt: 0.3,
        }}
      >
        {sizeObj.inStockLabel || "Made to Order"}
      </Typography>
    </Box>
  );
};

const QualityCard = ({ combo, isSelected, onClick, compact }) => {
  if (compact)
    return (
      <Box onClick={onClick} sx={{ ...compactBox(isSelected), minWidth: 64, px: 1.4, py: 0.7, textAlign: 'center' }}>
        {isSelected && <CompactCheck />}
        <Typography sx={{ fontWeight: 800, fontSize: '13px', lineHeight: 1.2, textTransform: 'uppercase', color: isSelected ? colors.primary : colors.textDark }}>
          {combo.Quality}
          <Box component='span' sx={{ fontWeight: 600, fontSize: '11px', color: colors.textMuted }}>{' · '}{combo.Color}</Box>
        </Typography>
        <Typography sx={{ fontSize: '9px', fontWeight: 600, lineHeight: 1.25, color: stockColor(combo.inStockLabel) }}>{combo.inStockLabel || 'Made to Order'}</Typography>
      </Box>
    );
  const key = `${combo.Quality}-${combo.Color}`;
  const badgeColor = QUALITY_COLOR_MAP[combo.Quality] || colors.textMuted;
  const availabilityColor = combo.inStockLabel === "In Stock"
    ? "#2e7d32"
    : combo.inStockLabel === "In Memo"
      ? "#ed6c02"
      : colors.textMuted;
  return (
    <Box
      onClick={onClick}
      sx={{
        cursor: "pointer",
        border: `2px solid ${isSelected ? colors.primary : colors.borderLight}`,
        backgroundColor: isSelected ? colors.accentLight : "#fff",
        borderRadius: "14px",
        px: 2.5,
        py: 1.5,
        position: "relative",
        transition: "all 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: isSelected
          ? "0 0 0 3px rgba(11,47,131,0.14), 0 4px 18px rgba(11,47,131,0.1)"
          : "0 1px 4px rgba(0,0,0,0.06)",
        "&:hover": {
          borderColor: colors.primary,
          boxShadow: "0 4px 18px rgba(11,47,131,0.12)",
          transform: "translateY(-1px)",
        },
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        minWidth: 80,
      }}
    >
      {isSelected && (
        <CheckCircleIcon
          sx={{
            position: "absolute",
            top: -8,
            right: -8,
            fontSize: "18px",
            color: colors.primary,
            bgcolor: "#fff",
            borderRadius: "50%",
          }}
        />
      )}
      <Typography
        sx={{
          fontWeight: 800,
          fontSize: "15px",
          color: isSelected ? colors.primary : badgeColor,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          lineHeight: 1.2,
        }}
      >
        {combo.Quality}
      </Typography>
      <Typography
        sx={{
          fontSize: "10px",
          color: colors.textMuted,
          fontWeight: 600,
          mt: 0.3,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {combo.Color}
      </Typography>
      <Typography
        sx={{
          fontSize: "9.5px",
          fontWeight: 600,
          color: availabilityColor,
          mt: 0.4,
        }}
      >
        {combo.inStockLabel || "Made to Order"}
      </Typography>
    </Box>
  );
};

// ── Main Drawer Component ─────────────────────────────────────────────────────
export default function CustomizerDrawer({
  open,
  onClose,
  rd1 = [],
  rd2 = [],
  defaultArticleId,
  onConfirm,
  storeInit,
  loginData,
  anchor = "right",
  sheetClassName,
  onExited,
}) {
  const isBottomDrawer = anchor === "bottom";
  const { format: formatCurrency, symbol: currencySymbol } = useCurrency();
  const [selectedMetal, setSelectedMetal] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedDiaQc, setSelectedDiaQc] = useState(null);
  const [selectedOrigin, setSelectedOrigin] = useState(null);

  const { stockMap, isStockLoading } = useProductStock(rd1, {
    storeinit: storeInit,
    loginUserDetail: loginData,
    autoFetch: open,
  });

  const articleStockById = useMemo(() => {
    const statusById = new Map();

    rd1.forEach((article) => {
      const articleId = article?.ArticleId;
      if (articleId == null) return;

      const stockStatus = resolveProductStockStatus(article, stockMap);
      const inMemo = stockStatus.isInMemo;
      const inStock = stockStatus.isInStock;

      statusById.set(articleId, {
        StockBarcode: stockStatus.barcode || article?.StockBarcode || "",
        InStock: stockStatus.InStock,
        InMemo: stockStatus.InMemo,
        inStockLabel: inStock ? "In Stock" : inMemo ? "In Memo" : isStockLoading ? "Checking Stock" : "Make to Order",
      });
    });

    return statusById;
  }, [rd1, stockMap, isStockLoading]);

  // ── 1. Unique metal combos (MetalTypeId + MetalColorId as key) sorted by Karat ──
  const metalCombos = useMemo(() => {
    const seen = new Set();
    const unique = rd1.filter((row) => {
      const key = `${row.MetalTypeId}-${row.MetalColorId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return unique
      .sort((a, b) => {
        const getKarat = (str) => {
          if (!str) return 0;
          const match = str.match(/\d+/);
          return match ? parseInt(match[0], 10) : 0;
        };
        return getKarat(a.MetalType) - getKarat(b.MetalType);
      })
      .map((combo) => {
        // Check if any article with this metal has InStock === 1
        const matchingArticles = rd1.filter(
          (r) =>
            r.MetalTypeId === combo.MetalTypeId &&
            r.MetalColorId === combo.MetalColorId,
        );
        const hasStock = matchingArticles.some(
          (article) => articleStockById.get(article.ArticleId)?.InStock === 1,
        );
        const hasMemo = matchingArticles.some(
          (article) => articleStockById.get(article.ArticleId)?.InMemo === 1,
        );
        return {
          ...combo,
          variantCount: new Set(
            matchingArticles.map((article) => article.ArticleNo ?? article.ArticleId),
          ).size,
          inStockLabel: hasStock
            ? "In Stock"
            : hasMemo
              ? "In Memo"
              : isStockLoading
                ? "Checking Stock"
                : "Make to Order",
        };
      });
  }, [rd1, articleStockById, isStockLoading]);

  // ── 1b. Enhance matchingArticles with their diamond's MaterialTypeName from rd2
  const matchingArticlesWithOrigin = useMemo(() => {
    if (!rd1?.length) return [];
    // Filter matching articles for selected metal
    const matching = selectedMetal
      ? rd1.filter(
        (r) =>
          r.MetalTypeId === selectedMetal.MetalTypeId &&
          r.MetalColorId === selectedMetal.MetalColorId,
      )
      : [];

    return matching.map((art) => {
      const diaStone = rd2.find(
        (stone) => stone.ArticleId === art.ArticleId && stone.StoneTypeid === 1,
      );
      const rawOrigin = diaStone?.MaterialTypeName;
      const normalizedOrigin =
        rawOrigin && rawOrigin.trim() !== ""
          ? rawOrigin
          : diaStone
            ? "Natural"
            : null;
      return {
        ...art,
        ...articleStockById.get(art.ArticleId),
        MaterialTypeName: normalizedOrigin,
      };
    });
  }, [rd1, selectedMetal, rd2, articleStockById]);

  // ── 1c. Unique Diamond Origin values for matching articles
  const availableOrigins = useMemo(() => {
    const origins = matchingArticlesWithOrigin
      .map((art) => art.MaterialTypeName)
      .filter((o) => o !== null && o !== undefined);
    return Array.from(new Set(origins));
  }, [matchingArticlesWithOrigin]);

  // ── 2. Set defaults from defaultArticleId or first combo when drawer opens ──
  useEffect(() => {
    if (!open || !metalCombos.length) return;

    let targetMetal = metalCombos[0];
    let targetSize = null;
    let targetOrigin = availableOrigins.length > 0 ? availableOrigins[0] : null;

    if (defaultArticleId) {
      const defArt = rd1.find((r) => r.ArticleId == defaultArticleId);
      if (defArt) {
        const found = metalCombos.find(
          (m) =>
            m.MetalTypeId === defArt.MetalTypeId &&
            m.MetalColorId === defArt.MetalColorId,
        );
        if (found) targetMetal = found;
        if (defArt.Size) targetSize = defArt.Size;

        const defStone = rd2.find(
          (s) => s.ArticleId == defaultArticleId && s.StoneTypeid === 1,
        );
        if (
          defStone?.MaterialTypeName &&
          defStone.MaterialTypeName.trim() !== ""
        ) {
          targetOrigin = defStone.MaterialTypeName;
        } else if (defStone) {
          targetOrigin = "Natural";
        }
      }
    }

    setSelectedMetal(targetMetal);
    setSelectedSize(targetSize);
    setSelectedOrigin(targetOrigin);
  }, [open, metalCombos, defaultArticleId, rd1, rd2]);

  // ── 4. Available sizes for selected metal and origin (Unique & Sorted) ──────
  const availableSizes = useMemo(() => {
    const matchingOriginArticles = matchingArticlesWithOrigin.filter(
      (r) => r.MaterialTypeName === selectedOrigin,
    );
    // Build unique sizes preserving per-size InStock from rd1
    const sizeMap = new Map();
    matchingOriginArticles.forEach((art) => {
      if (!art.Size) return;
      const rd1Article = rd1.find((a) => a.ArticleId === art.ArticleId);
      const articleStock = articleStockById.get(art.ArticleId) || rd1Article || {};
      const isInStock = articleStock.InStock === 1;
      const isInMemo = articleStock.InMemo === 1;
      if (!sizeMap.has(art.Size)) {
        sizeMap.set(art.Size, { isInStock, isInMemo });
      } else if (isInStock || isInMemo) {
        const current = sizeMap.get(art.Size);
        sizeMap.set(art.Size, {
          isInStock: current.isInStock || isInStock,
          isInMemo: current.isInMemo || isInMemo,
        });
      }
    });
    return Array.from(sizeMap.entries())
      .map(([size, status]) => ({
        size,
        inStockLabel: status.isInStock
          ? "In Stock"
          : status.isInMemo
            ? "In Memo"
            : isStockLoading
              ? "Checking Stock"
              : "Make to Order",
      }))
      .sort((a, b) => {
        const numA = parseFloat(a.size);
        const numB = parseFloat(b.size);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return String(a.size).localeCompare(String(b.size));
      });
  }, [matchingArticlesWithOrigin, selectedOrigin, rd1, articleStockById, isStockLoading]);

  // ── 5. Reset / set size when metal or origin changes ───────────────────────
  useEffect(() => {
    if (!selectedMetal) return;
    if (availableSizes.length > 0) {
      setSelectedSize((prev) =>
        availableSizes.find((s) => s.size === prev)
          ? prev
          : availableSizes[0].size,
      );
    } else {
      setSelectedSize(null);
    }
  }, [selectedMetal, selectedOrigin, availableSizes]);

  // ── 6. Active article (metal + size + origin) ──────────────────────────────
  const activeArticle = useMemo(() => {
    return selectCustomizationArticle({
      articles: matchingArticlesWithOrigin, stones: rd2,
      size: selectedSize, origin: selectedOrigin, diamondQuality: selectedDiaQc,
    });
  }, [matchingArticlesWithOrigin, selectedSize, selectedOrigin, selectedDiaQc, rd2]);

  // ── 7. Stone Quality options for selected metal & origin ───────────────────
  const stoneQualityCombos = useMemo(() => {
    const matchingIds = new Set(
      matchingArticlesWithOrigin
        .filter((r) => r.MaterialTypeName === selectedOrigin)
        .map((r) => String(r.ArticleId)),
    );
    const seen = new Set();
    return rd2
      .filter((r) => {
        if (!matchingIds.has(String(r.ArticleId))) return false;
        if (Number(r.StoneTypeid) !== 1) return false;
        // normalize key to uppercase to dedupe casing variants
        const key = `${r.Quality?.toUpperCase()}-${r.Color?.toUpperCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((r) => {
        // Check if any article carrying this diamond quality is InStock
        const articlesWithThisQuality = rd2
          .filter(
            (s) =>
              Number(s.StoneTypeid) === 1 &&
              s.Quality?.toUpperCase() === r.Quality?.toUpperCase() &&
              s.Color?.toUpperCase() === r.Color?.toUpperCase() &&
              matchingIds.has(String(s.ArticleId)),
          )
          .map((s) => s.ArticleId);
        const articlesForQuality = rd1.filter((article) =>
          articlesWithThisQuality.some((articleId) => String(articleId) === String(article.ArticleId)),
        );
        const hasStock = articlesForQuality.some(
          (article) => articleStockById.get(article.ArticleId)?.InStock === 1,
        );
        const hasMemo = articlesForQuality.some(
          (article) => articleStockById.get(article.ArticleId)?.InMemo === 1,
        );
        return {
          ...r,
          Quality: r.Quality?.toUpperCase(),
          Color: r.Color?.toUpperCase(),
          inStockLabel: hasStock
            ? "In Stock"
            : hasMemo
              ? "In Memo"
              : isStockLoading
                ? "Checking Stock"
                : "Make to Order",
        };
      });
  }, [rd2, rd1, matchingArticlesWithOrigin, selectedOrigin, articleStockById, isStockLoading]);

  useEffect(() => {
    if (!stoneQualityCombos.length) {
      setSelectedDiaQc(null);
      return;
    }
    if (defaultArticleId && rd2.length) {
      const defStone = rd2.find(
        (r) => String(r.ArticleId) === String(defaultArticleId) && Number(r.StoneTypeid) === 1,
      );
      if (defStone) {
        const key = `${defStone.Quality?.toUpperCase()}-${defStone.Color?.toUpperCase()}`;
        const exists = stoneQualityCombos.find(
          (c) => `${c.Quality}-${c.Color}` === key,
        );
        if (exists) {
          setSelectedDiaQc(key);
          return;
        }
      }
    }
    // Fallback: first combo
    setSelectedDiaQc(
      `${stoneQualityCombos[0].Quality}-${stoneQualityCombos[0].Color}`,
    );
  }, [stoneQualityCombos]); // intentional — reset when combos change

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleMetalSelect = (combo) => setSelectedMetal(combo);

  const handleConfirm = () => {
    onConfirm?.(
      activeArticle?.ArticleId,
      selectedSize,
      selectedDiaQc,
      selectedMetal,
      activeArticle,
    );
    onClose();
  };

  // ── Derived display ───────────────────────────────────────────────────────
  const price =
    activeArticle?.UnitCostWithmarkup ?? activeArticle?.TotalUnitCost ?? 0;
  const CurrencyCode = currencySymbol ?? loginData?.CurrencyCode ?? storeInit?.CurrencyCode ?? "";
  const hasData = metalCombos.length > 0;

  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { "aria-label": "Customize your piece", className: sheetClassName },
        transition: { onExited },
      }}
      sx={{
        zIndex: 99999,
        "& .MuiDrawer-paper": {
          width: isBottomDrawer ? "100%" : { xs: "100%", sm: "600px" },
          height: isBottomDrawer ? "auto" : "100%",
          maxHeight: isBottomDrawer ? "min(86dvh, calc(100dvh - 72px))" : undefined,
          borderRadius: isBottomDrawer ? "20px 20px 0 0" : undefined,
          overflow: isBottomDrawer ? "visible" : undefined,
          display: "flex",
          flexDirection: "column",
          bgcolor: "var(--catalog-canvas, #F8F7F4)",
          zIndex: 99999,
          boxShadow: "-12px 0 48px rgba(0,0,0,0.12)",
        },
      }}
    >
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          p: 3,
          borderBottom: `1px solid ${colors.borderLight}`,
          bgcolor: "#fff",
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: "10px",
                color: colors.textMuted,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
              }}
            >
              Customize Your Piece
            </Typography>
            {price > 0 && !isPriceHidden(storeInit) && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 1,
                  mt: 0.5,
                }}
              >
                <Typography
                  sx={{
                    fontSize: "22px",
                    fontWeight: 800,
                    color: colors.textDark,
                    letterSpacing: "-0.3px",
                  }}
                >
                  {CurrencyCode} {formatCurrency(price)}
                </Typography>
              </Box>
            )}
          </Box>
          <IconButton
            aria-label="Close customization"
            onClick={onClose}
            sx={{
              color: colors.textDark,
              bgcolor: "#f5f5f5",
              "&:hover": { bgcolor: "#ececec" },
              width: 36,
              height: 36,
              ...(isBottomDrawer && {
                position: "absolute", top: -56, left: "50%", transform: "translateX(-50%)",
                width: 44, height: 44, bgcolor: "#fff", color: "#222", boxShadow: 3,
                "&:hover": { bgcolor: "#fff" },
              }),
            }}
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>

        {/* ── Selection Summary ─────────────────────────────────────── */}
        {activeArticle && (
          <Box>
            <Typography
              sx={{
                fontSize: "9px",
                color: colors.textMuted,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                mb: 1,
              }}
            >
              Selected Config
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.8 }}>
              <Chip
                label={`${activeArticle.MetalType} · ${activeArticle.MetalColor}`}
                size="small"
                sx={{
                  bgcolor: "#fff",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: colors.textDark,
                  border: `1px solid ${colors.borderLight}`,
                  borderRadius: "6px",
                  height: "24px",
                }}
              />
              {selectedSize && (
                <Chip
                  label={`Size ${selectedSize}`}
                  size="small"
                  sx={{
                    bgcolor: "#fff",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: colors.textDark,
                    border: `1px solid ${colors.borderLight}`,
                    borderRadius: "6px",
                    height: "24px",
                  }}
                />
              )}
              {selectedDiaQc && (
                <Chip
                  label={selectedDiaQc.replace("-", " · ")}
                  size="small"
                  sx={{
                    bgcolor: "#fff",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: colors.textDark,
                    border: `1px solid ${colors.borderLight}`,
                    borderRadius: "6px",
                    height: "24px",
                  }}
                />
              )}
              {selectedOrigin && (
                <Chip
                  label={selectedOrigin}
                  size="small"
                  sx={{
                    bgcolor: "#fff",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: colors.textDark,
                    border: `1px solid ${colors.borderLight}`,
                    borderRadius: "6px",
                    height: "24px",
                  }}
                />
              )}
              {/* <Chip
                label={`Art# ${activeArticle.ArticleId}`}
                size="small"
                sx={{
                  bgcolor: colors.primary,
                  color: "#fff",
                  fontSize: "11px",
                  fontWeight: 700,
                  borderRadius: "6px",
                  height: "24px",
                }}
              /> */}
            </Box>
          </Box>
        )}
      </Box>

      {/* ── Scrollable Content ────────────────────────────────────────────── */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehaviorY: "contain", px: isBottomDrawer ? 2 : 3.5, py: isBottomDrawer ? 2 : 3 }}>
        {!hasData ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "60%",
              gap: 2,
              opacity: 0.5,
            }}
          >
            <DiamondIcon sx={{ fontSize: 48, color: colors.borderLight }} />
            <Typography sx={{ fontSize: "13px", color: colors.textMuted }}>
              Loading customization options…
            </Typography>
          </Box>
        ) : (
          <>
            {/* ── Section 1: Choice of Metal ────────────────────────────── */}
            <Box sx={{ mb: isBottomDrawer ? 2 : 4 }}>
              <SectionLabel>Choice of Metal</SectionLabel>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "repeat(2, minmax(0, 1fr))",
                    md: "repeat(4, minmax(0, 1fr))",
                  },
                  gap: isBottomDrawer ? 1 : 1.25,
                  alignItems: "stretch",
                }}
              >
                {metalCombos.map((combo) => {
                  const isSelected =
                    selectedMetal?.MetalTypeId === combo.MetalTypeId &&
                    selectedMetal?.MetalColorId === combo.MetalColorId;
                  return (
                    <MetalCard
                      key={`${combo.MetalTypeId}-${combo.MetalColorId}`}
                      combo={combo}
                      isSelected={isSelected}
                      onClick={() => handleMetalSelect(combo)}
                      compact={isBottomDrawer}
                    />
                  );
                })}
              </Box>
            </Box>


            {availableOrigins.length > 0 && (
              <Divider sx={{ mb: isBottomDrawer ? 2 : 3.5, borderColor: colors.borderLight }} />
            )}

            {/* ── Section: Diamond Origin ────────────────────────────── */}
            {availableOrigins.length > 0 && (
              <Box sx={{ mb: isBottomDrawer ? 2 : 4 }}>
                <SectionLabel>Diamond Origin</SectionLabel>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: isBottomDrawer ? 1 : 1.5 }}>
                  {availableOrigins.map((origin) => {
                    const isSelected = selectedOrigin === origin;
                    return (
                      <Box
                        key={origin}
                        onClick={() => setSelectedOrigin(origin)}
                        sx={{
                          cursor: "pointer",
                          border: `2px solid ${isSelected ? colors.primary : colors.borderLight}`,
                          backgroundColor: isSelected
                            ? colors.accentLight
                            : "#fff",
                          borderRadius: "14px",
                          px: 3.5,
                          py: 1.8,
                          position: "relative",
                          transition: "all 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
                          boxShadow: isSelected
                            ? "0 0 0 3px rgba(11,47,131,0.14), 0 4px 18px rgba(11,47,131,0.1)"
                            : "0 1px 4px rgba(0,0,0,0.06)",
                          "&:hover": {
                            borderColor: colors.primary,
                            boxShadow: "0 4px 18px rgba(11,47,131,0.12)",
                            transform: "translateY(-1px)",
                          },
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          minWidth: 110,
                        }}
                      >
                        {isSelected && (
                          <CheckCircleIcon
                            sx={{
                              position: "absolute",
                              top: -8,
                              right: -8,
                              fontSize: "18px",
                              color: colors.primary,
                              bgcolor: "#fff",
                              borderRadius: "50%",
                              zIndex: 1,
                            }}
                          />
                        )}
                        <Typography
                          sx={{
                            fontWeight: 800,
                            fontSize: "13px",
                            color: isSelected
                              ? colors.primary
                              : colors.textDark,
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                            lineHeight: 1.2,
                          }}
                        >
                          {origin}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            )}

            {stoneQualityCombos.length > 0 && (
              <Divider sx={{ mb: isBottomDrawer ? 2 : 3.5, borderColor: colors.borderLight }} />
            )}

            {/* ── Section 2: Diamond Quality ────────────────────────────── */}
            {stoneQualityCombos.length > 0 && (
              <Box sx={{ mb: isBottomDrawer ? 2 : 4 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1.5,
                  }}
                >
                  <SectionLabel>Diamond Quality</SectionLabel>
                  {!isBottomDrawer && (<Typography
                    sx={{
                      fontSize: "10px",
                      color: colors.primary,
                      fontWeight: 700,
                      cursor: "pointer",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                    }}
                  >
                    Diamond Guide
                  </Typography>)}
                </Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: isBottomDrawer ? 1 : 1.5 }}>
                  {stoneQualityCombos.map((combo) => {
                    const key = `${combo.Quality}-${combo.Color}`;
                    return (
                      <QualityCard
                        key={key}
                        combo={combo}
                        isSelected={selectedDiaQc === key}
                        onClick={() => setSelectedDiaQc(key)}
                        compact={isBottomDrawer}
                      />
                    );
                  })}
                </Box>
              </Box>
            )}

            {availableSizes.length > 0 && (
              <Divider sx={{ mb: isBottomDrawer ? 2 : 3.5, borderColor: colors.borderLight }} />
            )}
            {/* ── Section 3: Size ───────────────────────────────────────── */}

            {availableSizes.length > 0 ? (
              <Box sx={{ mb: isBottomDrawer ? 2 : 4 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1.5,
                  }}
                >
                  <SectionLabel>Select Size</SectionLabel>
                  {!isBottomDrawer && (<Typography
                    sx={{
                      fontSize: "10px",
                      color: colors.primary,
                      fontWeight: 700,
                      cursor: "pointer",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                    }}
                  >
                    Size Guide
                  </Typography>)}
                </Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: isBottomDrawer ? 1 : 1.5 }}>
                  {availableSizes.map((sizeObj) => (
                    <SizePill
                      key={sizeObj.size}
                      sizeObj={sizeObj}
                      isSelected={selectedSize === sizeObj.size}
                      onClick={() => setSelectedSize(sizeObj.size)}
                      compact={isBottomDrawer}
                    />
                  ))}
                </Box>
              </Box>
            ) : (
              <Box sx={{ mb: isBottomDrawer ? 2 : 4 }}>
                <SectionLabel>Size</SectionLabel>
                <Typography
                  sx={{
                    fontSize: "13px",
                    color: colors.textMuted,
                    fontWeight: 500,
                  }}
                >
                  Size not available
                </Typography>
              </Box>
            )}

            {/* End of content */}
          </>
        )}
      </Box>

      {/* ── Sticky Bottom Action Bar ─────────────────────────────────────── */}
      <Box
        sx={{
          p: 3,
          pb: isBottomDrawer ? "calc(24px + env(safe-area-inset-bottom))" : undefined,
          borderTop: `1px solid ${colors.borderLight}`,
          backgroundColor: "#fff",
          flexShrink: 0,
        }}
      >
        <Button
          fullWidth
          variant="contained"
          onClick={handleConfirm}
          disabled={!activeArticle}
          sx={{
            backgroundColor: colors.primary,
            color: "#fff",
            "&:hover": { backgroundColor: colors.btnHover },
            "&:disabled": {
              backgroundColor: colors.borderLight,
              color: colors.textMuted,
            },
            borderRadius: "10px",
            py: 1.8,
            fontWeight: 700,
            fontSize: "13px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            boxShadow: "0 4px 18px rgba(11,47,131,0.25)",
            transition: "all 0.2s ease",
          }}
        >
          Confirm Customisation
        </Button>
      </Box>
    </Drawer>
  );
}
