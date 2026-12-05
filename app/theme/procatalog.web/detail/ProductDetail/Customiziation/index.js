"use client";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import React, { useState, useMemo, useEffect } from "react";
import { Box, Typography } from "@mui/material";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { useProductStock } from "@/app/(core)/hooks/useProductStock";
import { resolveProductStockStatus } from "@/app/(core)/utils/product/stockUtils";
import { selectCustomizationArticle } from "@/app/(core)/utils/product/articleSelection";
import { useSolitaireDraft } from "@/app/(core)/components/product/customization/SolitaireCustomization";
import QuantityStepper from "@/app/components/testcheckout/components/QuantityStepper";

import ArticleCustomizerPanel from "@/app/(core)/components/product/customization/ArticleCustomizerPanel";

export default function CustomizerDrawer({
  open,
  onClose,
  rd1 = [],
  rd2 = [],
  defaultArticleId,
  onConfirm,
  solitaireCustomization,
  storeInit,
  loginData,
  showArticleId = true,
  quantity,
  onQuantityChange,
  onActiveArticleChange,
}) {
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
            String(r.MetalTypeId) === String(selectedMetal.MetalTypeId) &&
            String(r.MetalColorId) === String(selectedMetal.MetalColorId),
        )
      : [];

    return matching.map((art) => {
      const diaStone = rd2.find(
        (stone) =>
          String(stone.ArticleId) === String(art.ArticleId) &&
          Number(stone.StoneTypeid) === 1,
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
            String(m.MetalTypeId) === String(defArt.MetalTypeId) &&
            String(m.MetalColorId) === String(defArt.MetalColorId),
        );
        if (found) targetMetal = found;
        if (defArt.Size) targetSize = defArt.Size;

        const defStone = rd2.find(
          (s) => String(s.ArticleId) === String(defaultArticleId) && Number(s.StoneTypeid) === 1,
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
      const rd1Article = rd1.find((a) => String(a.ArticleId) === String(art.ArticleId));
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

  useEffect(() => {
    if (activeArticle) onActiveArticleChange?.(activeArticle);
  }, [activeArticle?.ArticleId]);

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
        const articlesForQuality = rd1.filter((a) =>
          articlesWithThisQuality.some((articleId) => String(articleId) === String(a.ArticleId)),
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
  const { options: solitaireOptions, setDraft: setSolitaireDraft } = useSolitaireDraft({
    open,
    enabled: solitaireCustomization?.enabled,
    articleId: activeArticle?.ArticleId,
    rd2,
    selection: solitaireCustomization?.selection,
  });

  const handleConfirm = () => {
    onConfirm?.(
      activeArticle?.ArticleId,
      selectedSize,
      selectedDiaQc,
      selectedMetal,
      activeArticle,
      solitaireOptions?.selection,
      quantity,
    );
    onClose();
  };

  // ── Derived display ───────────────────────────────────────────────────────
  const price =
    activeArticle?.UnitCostWithmarkup ?? activeArticle?.TotalUnitCost ?? 0;
  const CurrencyCode = currencySymbol ?? loginData?.CurrencyCode ?? storeInit?.CurrencyCode ?? "";

  return (
    <ArticleCustomizerPanel
      open={open}
      onClose={onClose}
      sheetClassName="tc-root"
      articleLabel={showArticleId && activeArticle ? `Art# ${activeArticle.ArticleId}` : undefined}
      priceLabel={price > 0 && !isPriceHidden(storeInit) ? `${CurrencyCode} ${formatCurrency(price)}` : undefined}
      metalCombos={metalCombos}
      selectedMetal={selectedMetal}
      onMetalChange={setSelectedMetal}
      origins={availableOrigins}
      selectedOrigin={selectedOrigin}
      onOriginChange={setSelectedOrigin}
      qualityCombos={stoneQualityCombos}
      selectedQuality={selectedDiaQc}
      onQualityChange={setSelectedDiaQc}
      sizes={availableSizes}
      selectedSize={selectedSize}
      onSizeChange={setSelectedSize}
      solitaireOptions={solitaireOptions}
      solitaireAvailability={activeArticle?.inStockLabel}
      onSolitaireChange={setSolitaireDraft}
      onConfirm={handleConfirm}
      canConfirm={Boolean(activeArticle)}
    >
      {typeof onQuantityChange === "function" && (
        <Box>
          <Typography component="h3" sx={{ mb: 1.25, fontSize: 15, fontWeight: 650 }}>Quantity</Typography>
          <QuantityStepper variant="square" value={quantity} onChange={onQuantityChange} />
        </Box>
      )}
    </ArticleCustomizerPanel>
  );
}
