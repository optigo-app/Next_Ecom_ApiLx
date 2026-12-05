"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import { useInView } from "framer-motion";
import { useMaster } from "@/app/(core)/contexts/MasterProvider";
import { SingleArticleProdListAPI } from "@/app/(core)/utils/API/ArticleSingleProdListAPI/ArticleSingleProdListAPI";
import { getSavedSolitaireSelection } from "@/app/(core)/utils/product/solitaireCustomization";
import { getStoneDetails } from "@/app/(core)/utils/product/stoneDetails";

function quantityWithUnit(value, unit) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? `${Number(number.toFixed(3))} ${unit}` : "";
}

function SpecificationRows({ rows }) {
  return (
    <Box component="dl" sx={{ m: 0, display: "grid", gap: 0.4, color: "var(--tc-text-muted, #555)", fontSize: "0.8rem" }}>
      {rows.filter(([, value]) => value).map(([label, value]) => (
        <Box key={label} component="div" sx={{ display: "flex", gap: 0.65, overflowWrap: "anywhere" }}>
          <Box component="dt" sx={{ fontWeight: 600, flexShrink: 0 }}>{label}:</Box>
          <Box component="dd" sx={{ m: 0, minWidth: 0 }}>{value}</Box>
        </Box>
      ))}
    </Box>
  );
}

export default function ShoppingBagItemSpecifications({ item, storeinit }) {
  const specsRef = useRef(null);
  const isNearViewport = useInView(specsRef, { once: true, margin: "160px" });
  const [articleDetails, setArticleDetails] = useState(null);
  const { diamondPriceGroups } = useMaster();
  const { autocode, designno } = item;
  const articleId = item.ArticleId ?? item.articleid;
  const articleNo = item.ArticleNo ?? item.articleno;
  const articleKey = JSON.stringify([autocode, designno, articleId, articleNo]);
  const savedSolitaire = getSavedSolitaireSelection(item, articleId);
  const showSolitaire = Number(storeinit?.IsSolitaireWebsite) === 1 || Boolean(savedSolitaire);
  const loadedArticleKey = articleDetails?.key;

  useEffect(() => {
    if (!isNearViewport || !showSolitaire || (!articleId && !articleNo) || loadedArticleKey === articleKey) return;

    let active = true;
    SingleArticleProdListAPI({ a: autocode, b: designno, ArticleId: articleId, ArticleNo: articleNo })
      .then(({ pdResp }) => {
        if (!active) return;
        const article = pdResp?.rd1?.find((row) =>
          (articleId && String(row.ArticleId) === String(articleId)) ||
          (articleNo && row.ArticleNo === articleNo),
        );
        const { solitaire } = getStoneDetails({ rd2: pdResp?.rd2, targetArticleId: article?.ArticleId ?? articleId });
        setArticleDetails({ key: articleKey, solitaire });
      })
      .catch(() => {
        if (active) setArticleDetails({ key: articleKey, solitaire: [] });
      });

    return () => { active = false; };
  }, [isNearViewport, showSolitaire, articleId, articleNo, articleKey, autocode, designno, loadedArticleKey]);

  const metal = [
    Number(storeinit?.IsMetalCustomization) === 1 && [item.metaltypename, item.metalcolorname].filter(Boolean).join(" "),
    Number(storeinit?.IsMetalWeight) === 1 && quantityWithUnit(item.Nwt ?? item.CW_Nwt, "g"),
  ].filter(Boolean).join(", ");
  const diamond = [
    Number(storeinit?.IsDiamondWeight) === 1 && quantityWithUnit(item.Dpcs, Number(item.Dpcs) === 1 ? "diamond" : "diamonds"),
    Number(storeinit?.IsDiamondWeight) === 1 && quantityWithUnit(item.Dwt, "ct"),
    Number(storeinit?.IsDiamondCustomization) === 1 && [item.diamondquality, item.diamondcolor].filter(Boolean).join(" / "),
  ].filter(Boolean).join(", ");
  const colorStone = [
    Number(storeinit?.IsStoneWeight) === 1 && quantityWithUnit(item.CSpcs, Number(item.CSpcs) === 1 ? "stone" : "stones"),
    Number(storeinit?.IsStoneWeight) === 1 && quantityWithUnit(item.CSwt, "ct"),
    Number(storeinit?.IsCsCustomization) === 1 && item.colorstonequality,
  ].filter(Boolean).join(", ");

  const savedOrigin = String(savedSolitaire?.originId);
  const savedQuality = diamondPriceGroups?.find((group) => group.value === (savedOrigin === "0" ? "-1" : savedOrigin))
    ?.qualities.find((quality) => quality.value === String(savedSolitaire?.qualityValue));
  const centerStones = articleDetails?.key === articleKey ? articleDetails.solitaire : [];
  const solitaireStones = centerStones.length ? centerStones : savedSolitaire ? [{}] : [];

  return (
    <Box ref={specsRef} sx={{ mt: 0.6 }}>
      <SpecificationRows rows={[
        ["SKU", [designno, item.StockNo && `(${item.StockNo})`].filter(Boolean).join(" ")],
        ["Size", item.Size],
        ["Metal", metal],
        ["Gross weight", Number(storeinit?.IsGrossWeight) === 1 && quantityWithUnit(item.Gwt, "g")],
        ["Diamond", diamond],
        ["Color stone", colorStone],
      ]} />
      {solitaireStones.length > 0 && (
        <Box sx={{ mt: 0.9 }}>
          <Typography sx={{ fontSize: "0.85rem", fontWeight: 600, mb: 0.4 }}>Solitaire Details</Typography>
          {solitaireStones.map((stone, index) => {
            const saved = index === 0 ? savedSolitaire : null;
            const quality = index === 0 ? savedQuality : null;
            return (
              <SpecificationRows key={index} rows={[
                ["Shape", stone.F !== "-" && stone.F],
                ["Carat", quantityWithUnit(saved?.SolitaireWeight || stone.N, "ct")],
                ["Quality", (quality ? [quality.Quality, quality.color] : saved ? [] : [stone.H, stone.J])
                  .filter((value) => value && value !== "-").join(" / ")],
              ]} />
            );
          })}
        </Box>
      )}
    </Box>
  );
}
