"use client";
import React, { useMemo, useState } from "react";
import { Box, Button, CircularProgress, Divider, IconButton, Skeleton, Typography } from "@mui/material";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import FavoriteIcon from "@mui/icons-material/Favorite";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import { useProductDetail } from "@/app/(core)/hooks/useProductDetail";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { useProductStock } from "@/app/(core)/hooks/useProductStock";
import { isDesignBaseItemInMap, isItemInMap } from "@/app/(core)/utils/API/GetCount/GetCountAPI";
import { getStockBarcodeForProduct, normalizeBarcode, resolveProductStockStatus } from "@/app/(core)/utils/product/stockUtils";
import { formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import ProductCustomizationSection from "@/app/(core)/components/product/customization/ProductCustomizationSection";
import useCustomizationMode from "@/app/(core)/components/product/customization/useCustomizationMode";
import CartQtyRemark from "@/app/(core)/components/product/cartExtras/CartQtyRemark";
import CustomizerDrawer from "@/app/theme/beluxjewel.web/detail/ProductDetail/Customiziation";
import RelatedProduct from "@/app/theme/beluxjewel.web/detail/ProductDetail/RelatedProduct/RelatedProduct";
import RecentlyViewed from "@/app/theme/beluxjewel.web/detail/ProductDetail/RecentlyViewed/RecentlyViewed";
import NewStockitem from "@/app/theme/beluxjewel.web/detail/ProductDetail/InstockProduct/NewStockitem";
import PreviewDialog from "@/app/theme/beluxjewel.web/detail/ProductDetail/New/PreviewDialog";

const BAR_BOTTOM = 64;
const ACCENT = "#000";

const Row = ({ label, children }) =>
  children ? (
    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.9, fontSize: 14 }}>
      <Typography sx={{ fontSize: 14, color: "#666" }}>{label}</Typography>
      <Typography sx={{ fontSize: 14, fontWeight: 600, textAlign: "right" }}>{children}</Typography>
    </Box>
  ) : null;

const num = (v) => {
  const n = parseFloat(v);
  return Number.isNaN(n) ? 0 : n;
};

const MobileProductDetail = ({ storeinit, searchParams, params }) => {
  const pd = useProductDetail({ storeinit, searchParams, params });
  const {
    storeInit, loginData, sizeData, singleProd, singleProd1, calculatedNetWeight, diaList, csList, SizeCombo,
    metalTypeCombo, metalType, metalColor, selectDiaQc, diaQcCombo, csQcCombo, selectCsQC, metalColorCombo,
    isPriceloading, filteredVideos, addToCardFlag, wishListFlag, isCartBtnLoading, isWishBtnLoading, isDataFound,
    pdLoadImage, derivedIsMediaReady, getImagesArr, rd1Data: rd1, rd2Data: rd2, customizationDetail, rd1CartMap,
    isImageDialogOpen, SelectedImageIndex, loadingdata, SimilarBrandArr, recentlyViewedArr, stockItemArr, cartArr,
    defaultArticleId, handleCart, cartQty, cartRemark, isCartExtrasSaving, handleCartQtyChange, handleCartRemarkChange,
    handleWishList, handleCustomChange, handleDesignCustomChange, handleCustomizerConfirm, handleMetalWiseColorImg,
    handleMetalWiseColorImgWithFlag, HandleImageDialogOpen, HandleImageDialogClose, handleMoveToDetail,
    handleCartandWish, SizeSorting, storeCartArr, storeWishArr, initialDecodeUrl, productSchema, decodeUrl,
  } = pd;

  const { format: formatCurrency, symbol: currencySymbol } = useCurrency();
  const [tab, setTab] = useState("details");

  const { rawArticle, isDesignBase, isModeKnown, activeArticle, defaultArticle } = useCustomizationMode({
    rd1, customizationDetail, defaultArticleId, initialDecodeUrl, loadingdata, isPriceloading,
  });
  const displayArticle = activeArticle || rawArticle || defaultArticle;
  const cartIdentityArticle = isDesignBase ? displayArticle : activeArticle;
  const isCartRestore = Number(initialDecodeUrl?.fromCart) === 1;
  const isLoading = isPriceloading || pdLoadImage || loadingdata;

  const norm = (v) => String(v ?? "").trim().toLowerCase();
  const metalOpt = metalTypeCombo?.find((o) => norm(o?.metaltype) === norm(metalType));
  const [dq, dc] = String(selectDiaQc || "").split(",");
  const diaOpt = diaQcCombo?.find((o) => norm(o?.Quality) === norm(dq) && norm(o?.color) === norm(dc));
  const colorOpt = metalColorCombo?.find(
    (o) => norm(o?.colorcode) === norm(metalColor) || norm(o?.metalcolorname) === norm(metalColor) || Number(o?.id) === Number(displayArticle?.MetalColorId),
  );

  const activeVariant = isDesignBase
    ? {
        IsDesignBaseWeb: 1,
        autocode: cartIdentityArticle?.autocode,
        metaltypeid: metalOpt?.Metalid ?? displayArticle?.MetalTypeId ?? displayArticle?.Metalid,
        metalcolorid: colorOpt?.id ?? displayArticle?.MetalColorId,
        diamondqualityid: diaOpt?.QualityId ?? 0,
        diamondcolorid: diaOpt?.ColorId ?? 0,
        DesignSize: sizeData ?? displayArticle?.Size ?? "",
      }
    : { autocode: cartIdentityArticle?.autocode ?? singleProd?.autocode, ArticleNo: cartIdentityArticle?.ArticleNo ?? singleProd?.ArticleNo };
  const cartEntry = rd1CartMap?.[cartIdentityArticle?.ArticleId];
  const inMap = isDesignBase ? isDesignBaseItemInMap : isItemInMap;
  const isAddedToCart = storeCartArr?.__hydrated
    ? inMap(storeCartArr, activeVariant)
    : cartEntry != null ? cartEntry.IsInCart === 1 : addToCardFlag !== null ? addToCardFlag : singleProd?.IsInCart === 1;
  const isInWishlist = storeWishArr?.__hydrated
    ? inMap(storeWishArr, activeVariant)
    : cartEntry != null ? cartEntry.IsInWish === 1 : wishListFlag !== null ? wishListFlag : singleProd?.IsInWish === 1;
  const isReady = Boolean(storeCartArr?.__hydrated);

  const stockProducts = useMemo(() => [activeArticle, singleProd1, singleProd].filter(Boolean), [activeArticle, singleProd1, singleProd]);
  const { stockMap } = useProductStock(stockProducts, { storeinit: storeInit, loginUserDetail: loginData, autoFetch: Boolean(singleProd || activeArticle) });
  const stockArticle = activeArticle || singleProd1 || singleProd;
  const stockBarcode = getStockBarcodeForProduct(stockArticle, stockMap);
  const stockRec = stockBarcode ? stockMap.get(normalizeBarcode(stockBarcode)) : null;
  const anyInStock = (rd1 || []).some((a) => resolveProductStockStatus(a, stockMap).isInStock);
  const designStock = Number(singleProd?.IsInReadyStock ?? singleProd1?.IsInReadyStock);
  const stockStatus = anyInStock || (stockRec && stockRec.InMemo !== 1 && stockRec.InStock === 1) || designStock === 1
    ? 1 : (stockRec && stockRec.InMemo === 1) || designStock === 2 ? 2 : 0;

  const media = [
    ...(getImagesArr || []).map((src) => ({ type: "image", src })),
    ...(filteredVideos || []).map((src) => ({ type: "video", src })),
  ].filter((m) => m.src && !m.src.includes("undefined"));

  const title = formatTitleLine(singleProd?.TitleLine) && singleProd?.TitleLine;
  const price = activeArticle?.UnitCostWithmarkup ?? activeArticle?.TotalUnitCost ?? singleProd?.UnitCostWithmarkup ?? singleProd?.UnitCostWithMarkUp ?? 0;
  const priceLoading = isLoading && !activeArticle && !singleProd?.UnitCostWithmarkup && !singleProd?.UnitCostWithMarkUp;
  const netWt = initialDecodeUrl?.nwt && Number.isFinite(Number(initialDecodeUrl.nwt)) ? Number(initialDecodeUrl.nwt)
    : calculatedNetWeight ?? displayArticle?.NetWeight ?? singleProd1?.NetWeight ?? singleProd?.NetWeight ?? singleProd?.Nwt;

  const defDia = rd2?.find((r) => Number(r.ArticleId) === Number(displayArticle?.ArticleId) && Number(r.StoneTypeid) === 1) || null;
  const defDiaLabel = defDia ? [defDia.Quality, defDia.Color].map((v) => String(v ?? "").trim().toUpperCase()).filter(Boolean).join("-") || null : null;
  const selDiaLabel = selectDiaQc && !String(selectDiaQc).includes("undefined") ? String(selectDiaQc).replace(",", "-").toUpperCase() : null;
  const diaLabel = isDesignBase ? selDiaLabel || defDiaLabel : defDiaLabel;
  const diaOrigin = String(defDia?.MaterialTypeName ?? "").trim();
  const metalLabel = isDesignBase
    ? metalOpt?.metaltype || metalType || displayArticle?.MetalType || singleProd?.MetalTypePurity
    : activeArticle?.MetalType || metalOpt?.metaltype || displayArticle?.MetalType || metalType || singleProd?.MetalTypePurity;

  const pick = (a, b) => (activeArticle ? activeArticle?.[a] : singleProd1?.[b] ?? singleProd?.[b]);
  const breakup = [
    ["Metal", num(pick("TotalMetalCost", "Metal_Cost"))],
    ["Diamond", num(pick("TotalDiamondCost", "Diamond_Cost"))],
    ["Stone", num(pick("TotalColorStoneCost", "ColorStone_Cost"))],
    ["MISC", num(pick("TotalMiscCost", "Misc_Cost"))],
    ["Labour", num(pick("TotalMakingCost", "Labour_Cost"))],
    ["Other", activeArticle
      ? num(activeArticle.TotalOtherCost) + num(activeArticle.TotalSettingCost) + num(activeArticle.TotalDiamondhandlingCost) + num(activeArticle.TotalCSSettingCost) + num(activeArticle.TotalDiaSettingCost)
      : num(singleProd1?.Other_Cost ?? singleProd?.Other_Cost) + num(singleProd1?.Size_MarkUp ?? singleProd?.Size_MarkUp) + num(singleProd1?.DesignMarkUpAmount ?? singleProd?.DesignMarkUpAmount)
        + num(singleProd1?.ColorStone_SettingCost ?? singleProd?.ColorStone_SettingCost) + num(singleProd1?.Diamond_SettingCost ?? singleProd?.Diamond_SettingCost) + num(singleProd1?.Misc_SettingCost ?? singleProd?.Misc_SettingCost)],
  ].filter(([, c]) => c !== 0);
  const showBreakup = !isPriceHidden(storeInit) && storeInit?.IsPriceBreakUp == 1
    && (activeArticle ? activeArticle?.IsMrpBase != 1 : (singleProd ?? singleProd1)?.IsMrpBase != 1) && breakup.length > 0;

  if (loadingdata && !(decodeUrl?.b || decodeUrl?.title || decodeUrl?.a || decodeUrl?.img)) {
    return <Box sx={{ p: 1 }}><Skeleton variant="rectangular" height="55vh" /><Skeleton sx={{ mt: 2 }} width="60%" /><Skeleton width="40%" /></Box>;
  }
  if (isDataFound) {
    return <Box sx={{ height: "70vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Data not Found!!</Box>;
  }

  const toggleWish = (e) => handleWishList({ ...e, target: { ...(e?.target || {}), checked: !isInWishlist } }, singleProd);
  const stockChip = stockStatus
    ? { label: stockStatus === 2 ? "In Memo" : "In Stock", color: stockStatus === 2 ? "#9A5A00" : "#216E3A", bg: stockStatus === 2 ? "#FFF4DF" : "#E8F5EC" }
    : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      <Box sx={{ pb: `${BAR_BOTTOM + 90}px`, bgcolor: "#fff" }}>
        <Box sx={{ position: "relative", bgcolor: "#f6f6f6", "& .swiper-pagination-bullet-active": { bgcolor: ACCENT } }}>
          {!derivedIsMediaReady && !media.length ? (
            <Skeleton variant="rectangular" sx={{ width: "100%", aspectRatio: "3/4" }} />
          ) : (
            <Swiper modules={[Pagination]} pagination={{ clickable: true }} key={media.map((m) => m.src).join("|")}>
              {(media.length ? media : [{ type: "image", src: "/image-not-found.jpg" }]).map((m, i) => (
                <SwiperSlide key={`${m.src}-${i}`}>
                  <Box onClick={() => HandleImageDialogOpen(i)} sx={{ width: "100%", aspectRatio: "3/4", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {m.type === "video" ? (
                      <video src={m.src} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.src} alt={title || ""} style={{ width: "100%", height: "100%", objectFit: "contain" }} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/image-not-found.jpg"; }} />
                    )}
                  </Box>
                </SwiperSlide>
              ))}
            </Swiper>
          )}
          <IconButton
            onClick={toggleWish}
            disabled={isWishBtnLoading || !isReady}
            sx={{ position: "absolute", top: 10, right: 10, zIndex: 5, bgcolor: "rgba(255,255,255,0.9)" }}
          >
            {isWishBtnLoading ? <CircularProgress size={20} /> : isInWishlist ? <FavoriteIcon sx={{ color: "#e11d48" }} /> : <FavoriteBorderIcon />}
          </IconButton>
        </Box>

        <Box sx={{ px: 2, pt: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>{title || singleProd?.designno}</Typography>
              <Typography sx={{ fontSize: 13, color: "#777", mt: 0.3 }}>
                {singleProd?.designno}{(activeArticle?.ArticleNo || singleProd?.ArticleNo) ? ` · Art# ${activeArticle?.ArticleNo || singleProd?.ArticleNo}` : ""}
              </Typography>
            </Box>
            {stockChip && (
              <Box sx={{ px: 1.2, py: 0.4, borderRadius: "4px", fontSize: 12, fontWeight: 600, color: stockChip.color, bgcolor: stockChip.bg, flexShrink: 0 }}>{stockChip.label}</Box>
            )}
          </Box>

          {!isPriceHidden(storeInit) && (
            <Typography sx={{ fontSize: 22, fontWeight: 700, mt: 1.2 }}>
              <span>{currencySymbol ?? storeInit?.CurrencyCode} </span>
              {priceLoading ? <Skeleton variant="rounded" width={120} height={28} sx={{ display: "inline-block" }} /> : formatCurrency(price)}
            </Typography>
          )}

          <ProductCustomizationSection
            storeInit={storeInit}
            isDesignBase={isDesignBase}
            isModeKnown={isModeKnown}
            designBaseInDrawer
            designProps={{
              singleProd,
              articleIdentity: displayArticle,
              metalType,
              metalTypeName: initialDecodeUrl?.metalTypeName || "",
              metalColor,
              metalColorName: initialDecodeUrl?.metalColorName || "",
              isCartRestore,
              metalTypeCombo,
              metalColorCombo,
              diaQcCombo,
              diaList,
              selectDiaQc,
              csQcCombo,
              csList,
              selectCsQC,
              SizeSorting,
              SizeCombo,
              sizeData,
              onChange: handleDesignCustomChange || handleCustomChange,
              handleMetalWiseColorImg,
              handleMetalWiseColorImgWithFlag,
              showColorStoneCustomization: false,
            }}
            ArticleDrawer={CustomizerDrawer}
            articleDrawerProps={{ rd1, rd2, defaultArticleId, onConfirm: handleCustomizerConfirm, loginData }}
          />

          <Box sx={{ display: "flex", mt: 2.5, borderBottom: "1px solid #eee" }}>
            {[["details", "Details"], ...(showBreakup ? [["breakup", "Price Breakup"]] : [])].map(([k, l]) => (
              <Box key={k} onClick={() => setTab(k)} sx={{ flex: 1, textAlign: "center", py: 1.2, fontSize: 13, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", cursor: "pointer", borderBottom: tab === k ? `2px solid ${ACCENT}` : "2px solid transparent", color: tab === k ? "#000" : "#888" }}>{l}</Box>
            ))}
          </Box>

          {tab === "details" || !showBreakup ? (
            <Box sx={{ py: 1 }}>
              <Row label="Metal Purity">{metalLabel}</Row>
              <Row label="Diamond Quality">{diaLabel}</Row>
              <Row label="Diamond Origin">{diaOrigin}</Row>
              {storeInit?.IsMetalWeight === 1 && <Row label="Net Weight">{netWt != null && netWt !== "" ? `${Number(netWt).toFixed(3)} gm` : "-"}</Row>}
              <Row label="Size">{sizeData || displayArticle?.Size}</Row>
              {(singleProd1?.description ?? singleProd?.description) && (
                <Typography sx={{ fontSize: 13, color: "#555", mt: 1.5, lineHeight: 1.6 }}>
                  {singleProd1?.description ?? singleProd?.description}
                </Typography>
              )}
            </Box>
          ) : (
            <Box sx={{ py: 1 }}>
              {breakup.map(([label, cost]) => (
                <Row key={label} label={label}>{`${currencySymbol ?? ""} ${formatCurrency(cost)}`}</Row>
              ))}
              <Divider sx={{ my: 1 }} />
              <Row label="Total">{`${currencySymbol ?? ""} ${formatCurrency(price)}`}</Row>
            </Box>
          )}

          {typeof handleCartQtyChange === "function" && (
            <Box sx={{ mt: 1 }}>
              <CartQtyRemark
                isInCart={isAddedToCart}
                quantity={cartQty}
                onQuantityChange={handleCartQtyChange}
                remark={cartRemark}
                onRemarkChange={handleCartRemarkChange}
                isSaving={isCartExtrasSaving}
              />
            </Box>
          )}
        </Box>

        {stockItemArr?.length > 0 && stockItemArr?.[0]?.stat_code != 1005 && storeInit?.IsStockWebsite === 1 && (
          <NewStockitem stockItemArr={stockItemArr} storeInit={storeInit} loginInfo={loginData} cartArr={cartArr} check={!isPriceHidden(storeInit)} handleCartandWish={handleCartandWish} />
        )}
        {storeInit?.IsProductDetailSimilarDesign == 1 && SimilarBrandArr?.length > 0 && SimilarBrandArr?.[0]?.stat_code != 1005 && (
          <RelatedProduct SimilarBrandArr={SimilarBrandArr} handleMoveToDetail={handleMoveToDetail} storeInit={storeInit} loginInfo={loginData} />
        )}
        {recentlyViewedArr?.length > 0 && (
          <RecentlyViewed recentlyViewedArr={recentlyViewedArr} handleMoveToDetail={handleMoveToDetail} storeInit={storeInit} loginInfo={loginData} />
        )}
      </Box>

      <Box
        sx={{
          position: "fixed", left: 0, right: 0, bottom: BAR_BOTTOM, zIndex: 1100, bgcolor: "#fff",
          borderTop: "1px solid #eee", px: 2, py: 1.2, display: "flex", gap: 1.5,
        }}
      >
        {!isReady || isLoading ? (
          <Skeleton variant="rounded" height={46} sx={{ flex: 1 }} />
        ) : (
          <Button
            fullWidth
            disabled={isCartBtnLoading}
            onClick={() => handleCart(!isAddedToCart)}
            sx={{
              height: 46, borderRadius: "4px", textTransform: "none", fontSize: 15, fontWeight: 600,
              bgcolor: isAddedToCart ? "#fff" : "#000", color: isAddedToCart ? "#000" : "#fff", border: "1px solid #000",
              "&:hover": { bgcolor: isAddedToCart ? "#f5f5f5" : "#222" },
            }}
          >
            {isCartBtnLoading ? <CircularProgress size={20} sx={{ color: isAddedToCart ? "#000" : "#fff" }} /> : isAddedToCart ? "Remove from cart" : "Add to cart"}
          </Button>
        )}
      </Box>

      <PreviewDialog media={media} onClose={HandleImageDialogClose} open={isImageDialogOpen} selectedIndex={SelectedImageIndex} />
    </>
  );
};

export default MobileProductDetail;
