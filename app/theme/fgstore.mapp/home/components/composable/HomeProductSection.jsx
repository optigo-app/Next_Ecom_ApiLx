"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Box, Skeleton } from "@mui/material";
import Headers from "./Headers";
import ProductCard from "./Card";
import { PanelVariant, BandVariant, ShowcaseVariant } from "./SectionVariants";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { formatRedirectTitleLine, formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import { compressAndEncode } from "@/app/(core)/utils/Encoder&Decoder";

const NOT_FOUND = "/image-not-found.jpg";

const SectionSkeleton = () => (
  <>
    <Headers title={title} />
    <Box sx={{ display: "flex", gap: 1.5, px: 1.5, pb: 3, overflow: "hidden" }}>
      {[0, 1, 2].map((i) => (
        <Box key={i} sx={{ minWidth: "200px", width: "200px" }}>
          <Skeleton variant="rectangular" width="200px" height={180} sx={{ borderRadius: 2, bgcolor: "rgba(0,0,0,0.06)" }} />
          <Skeleton variant="text" width="80%" sx={{ mt: 1 }} />
          <Skeleton variant="text" width="50%" />
        </Box>
      ))}
    </Box>
  </>
);

export default function HomeProductSection({ title, endpoint, viewMoreUrl, scrollKey, storeinit, initialData, variant, subtitle }) {
  const { format: formatCurrency } = useCurrency();
  const { loginUserDetail, islogin, storeInit: storeInitCtx } = useStore();
  const store = storeinit || storeInitCtx;
  const { push } = useNextRouterLikeRR();
  const isFetchingRef = useRef(false);
  const lastUserRef = useRef(null);

  const mapItems = useCallback(
    (list) => {
      const cdn = store?.CDNDesignImageFolThumb || store?.CDNDesignImageFol || "";
      return (list || [])
        .filter((item) => item?.designno && Number(item?.UnitCostWithMarkUp) > 0)
        .map((item) => ({
          ...item,
          validatedImageURL: cdn && item.ImageCount !== 0 ? `${cdn}${item.designno}~1.jpg` : NOT_FOUND,
        }));
    },
    [store],
  );

  const serverLoaded = Array.isArray(initialData);
  const hasInitial = serverLoaded;
  const [items, setItems] = useState(() => (serverLoaded ? mapItems(initialData) : []));
  const [loading, setLoading] = useState(!serverLoaded);

  const fetchItems = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeInit: store, loginUserDetail }),
      });
      const json = await res.json();
      setItems(mapItems(json?.Data?.rd || json?.rd || []));
    } catch (err) {
      console.error(`[${title}] fetch error:`, err);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
    }
  }, [endpoint, store, loginUserDetail, mapItems, title]);

  useEffect(() => {
    const sig = `${Boolean(islogin)}_${loginUserDetail?.id || loginUserDetail?.userid || 0}_${loginUserDetail?.pricemanagement_laboursetid || 0}`;
    if (lastUserRef.current === null && hasInitial) {
      lastUserRef.current = sig;
      return;
    }
    if (lastUserRef.current !== sig) {
      lastUserRef.current = sig;
      fetchItems();
    }
  }, [islogin, loginUserDetail, hasInitial, fetchItems]);

  const handleNavigation = (product, index) => {
    const titleLine = product?.TitleLine;
    const obj = {
      a: product?.autocode,
      b: product?.designno,
      m: loginUserDetail?.MetalId,
      d: loginUserDetail?.cmboDiaQCid,
      c: loginUserDetail?.cmboCSQCid,
      f: {},
      img: product?.validatedImageURL,
      ArticleNo: product?.ArticleNo || product?.articleno || "",
      ArticleId: product?.ArticleId ?? null,
      title: titleLine ?? "",
      nwt: product?.Nwt ?? 0,
      price: product?.UnitCostWithMarkUp ?? 0,
      mediaDet: product?.ImageVideoDetail ?? "",
      metalColorId: product?.MetalColorid ?? null,
    };
    if (scrollKey) sessionStorage.setItem(scrollKey, `product-${index}`);
    push(`/d/${formatRedirectTitleLine(titleLine)}${product?.designno}?p=${encodeURIComponent(compressAndEncode(JSON.stringify(obj)))}`);
  };

  if (loading) return <SectionSkeleton />;
  if (!items.length) return null;

  const VariantComp = { panel: PanelVariant, band: BandVariant, showcase: ShowcaseVariant }[variant];
  if (VariantComp)
    return (
      <VariantComp
        title={title}
        subtitle={subtitle}
        items={items}
        price={(p) => formatCurrency(p?.UnitCostWithMarkUp)}
        onItem={handleNavigation}
        onViewMore={() => push(viewMoreUrl)}
      />
    );

  return (
    <>
      <Headers title={title} onViewMore={() => push(viewMoreUrl)} />
      <Box
        sx={{
          display: "flex",
          overflowX: "auto",
          gap: 1.5,
          pb: 3,
          px: 1.5,
          "&::-webkit-scrollbar": { display: "none" },
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {items.map((product, index) => (
          <ProductCard
            key={`${endpoint}_${product?.designno || index}`}
            product={product}
            minWidth="200px"
            maxWidth="200px"
            onClick={() => handleNavigation(product, index)}
            image={product?.validatedImageURL}
            title={[product?.designno, product?.TitleLine && formatTitleLine(product?.TitleLine)].filter(Boolean).join(" - ")}
            price={formatCurrency(product?.UnitCostWithMarkUp)}
          />
        ))}
      </Box>
    </>
  );
}
