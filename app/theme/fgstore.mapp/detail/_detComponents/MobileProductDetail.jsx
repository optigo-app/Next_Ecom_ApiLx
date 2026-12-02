"use client";
import React, { useMemo, useState } from "react";
import { Box, Button, CircularProgress, Divider, IconButton, Skeleton, Tab, Tabs, Typography } from "@mui/material";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import { ChevronRight, Heart, Share2, ShoppingBag } from "lucide-react";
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
import ProductDetailsSection from "./ProductStoneDetails";
import { getDeliveryInfo } from "@/app/theme/procatalog.web/detail/ProductDetail/New/deliveryUtils";
import { getCardImageUrl } from "@/app/(core)/utils/product/productListingHelpers";
import ProductCard from "../../product/ProductCard";
import styles from "../../MobileCatalog.module.css";
import NewStockitem from "@/app/theme/beluxjewel.web/detail/ProductDetail/InstockProduct/NewStockitem";
import PreviewDialog from "@/app/theme/beluxjewel.web/detail/ProductDetail/New/PreviewDialog";
import { getDetailPrice, getDetailNetWeight, resolveDetailSelection } from "../../productState";
import DetailPageSkeleton from "../DetailPageSkeleton";
import { DetailFrame, DetailHero, DetailContent } from "./DetailScrollLayout";

function ProductShelf({ label, eyebrow, products, storeInit, loginData, onSelect }) {
  return (
    <Box component="section" aria-label={label} sx={{ minWidth: 0, mt: 1, py: 2, borderRadius: "22px", bgcolor: "#f2e7f4", border: "1px solid #eadced", overflow: "hidden" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, px: 1.75, mb: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 9, letterSpacing: 1.5, fontWeight: 600, color: "#9a728f", mb: 0.5 }}>{eyebrow}</Typography>
          <Typography component="h2" sx={{ fontSize: 20, lineHeight: 1.2, fontWeight: 600, color: "#503747", letterSpacing: -0.4 }}>{label}</Typography>
        </Box>
        <Box component="span" sx={{ flexShrink: 0, px: 1, py: 0.5, bgcolor: "rgba(255,255,255,.75)", borderRadius: "999px", fontSize: 10, color: "#916a86" }}>{products.length} {products.length === 1 ? "design" : "designs"}</Box>
      </Box>
      <Box sx={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "calc((100% - 44px) / 2)", gap: "10px", overflowX: "auto", px: "14px", pb: 0.5, scrollSnapType: "x proximity", scrollPaddingInline: "14px", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
        {products.map((product, index) => (
          <ProductCard
            key={product.ArticleNo || product.id || product.designno || index}
            productData={product}
            imageUrl={getCardImageUrl(product, storeInit)}
            storeInit={storeInit}
            loginUserDetail={loginData}
            handleMoveToDetail={onSelect}
            related
          />
        ))}
      </Box>
    </Box>
  );
}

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
    derivedIsMediaReady, getImagesArr, rd1Data: rd1, rd2Data: rd2, customizationDetail, rd1CartMap,
    isImageDialogOpen, SelectedImageIndex, loadingdata, SimilarBrandArr, recentlyViewedArr, stockItemArr, cartArr,
    defaultArticleId, handleCart, cartQty, cartRemark, isCartExtrasSaving, handleCartQtyChange, handleCartRemarkChange,
    handleWishList, handleCustomChange, handleDesignCustomChange, handleCustomizerConfirm, handleMetalWiseColorImg,
    handleMetalWiseColorImgWithFlag, HandleImageDialogOpen, HandleImageDialogClose, handleMoveToDetail,
    handleCartandWish, storeCartArr, storeWishArr, initialDecodeUrl, decodeUrl, hasUserChangedCartMetal, productSchema, SizeSorting,
  } = pd;

  const { format: formatCurrency, symbol } = useCurrency();
  const currencySymbol = symbol ?? loginData?.CurrencyCode ?? storeInit?.CurrencyCode ?? "";
  const [tab, setTab] = useState("details");

  const { rawArticle, isDesignBase, isModeKnown, activeArticle, defaultArticle } = useCustomizationMode({
    rd1, customizationDetail, defaultArticleId, initialDecodeUrl, loadingdata, isPriceloading,
  });
  const displayArticle = activeArticle || rawArticle || defaultArticle;
  const cartIdentityArticle = isDesignBase ? displayArticle : activeArticle;
  const isCartRestore = Number(initialDecodeUrl?.fromCart) === 1;
  const isLoading = isPriceloading || loadingdata;

  const { metalOpt, colorOpt, activeVariant } = resolveDetailSelection({
    isDesignBase, displayArticle, activeArticle, singleProd, metalType, metalColor,
    selectDiaQc, sizeData, metalTypeCombo, metalColorCombo, diaQcCombo,
  });
  const cartEntry = rd1CartMap?.[cartIdentityArticle?.ArticleId];
  const inMap = isDesignBase ? isDesignBaseItemInMap : isItemInMap;
  const isAddedToCart = storeCartArr?.__hydrated
    ? inMap(storeCartArr, activeVariant)
    : cartEntry != null ? cartEntry.IsInCart === 1 : addToCardFlag !== null ? addToCardFlag : singleProd?.IsInCart === 1;
  const isInWishlist = storeWishArr?.__hydrated
    ? inMap(storeWishArr, activeVariant)
    : cartEntry != null ? cartEntry.IsInWish === 1 : wishListFlag !== null ? wishListFlag : singleProd?.IsInWish === 1;
  const isReady = Boolean(storeCartArr?.__hydrated);
  const isWishReady = Boolean(storeWishArr?.__hydrated);

  const stockProducts = useMemo(() => [activeArticle, singleProd1, singleProd].filter(Boolean), [activeArticle, singleProd1, singleProd]);
  const { stockMap } = useProductStock(stockProducts, { storeinit: storeInit, loginUserDetail: loginData, autoFetch: Boolean(singleProd || activeArticle) });
  const stockArticle = activeArticle || singleProd1 || singleProd;
  const stockBarcode = getStockBarcodeForProduct(stockArticle, stockMap);
  const stockRec = stockBarcode ? stockMap.get(normalizeBarcode(stockBarcode)) : null;
  const deliveryInfo = getDeliveryInfo(singleProd, singleProd1, stockItemArr);
  const anyInStock = (rd1 || []).some((a) => resolveProductStockStatus(a, stockMap).isInStock);
  const designStock = Number(singleProd?.IsInReadyStock ?? singleProd1?.IsInReadyStock);
  const isInStock = stockRec ? stockRec.InMemo !== 1 && stockRec.InStock === 1 : deliveryInfo.isInStock;
  const isInMemo = stockRec ? stockRec.InMemo === 1 : deliveryInfo.isInMemo;
  const stockStatus = anyInStock || isInStock || designStock === 1
    ? 1 : isInMemo || designStock === 2 ? 2 : 0;

  const media = [
    ...(getImagesArr || []).map((src) => ({ type: "image", src })),
    ...(filteredVideos || []).map((src) => ({ type: "video", src })),
  ].filter((m) => m.src && !m.src.includes("undefined"));

  const articleNo = displayArticle?.ArticleNo || singleProd?.ArticleNo || initialDecodeUrl?.ArticleNo;
  const title = formatTitleLine(singleProd?.TitleLine) || articleNo || singleProd?.designno || initialDecodeUrl?.b;
  const articleLabel = articleNo && articleNo !== title ? articleNo : null;
  const price = getDetailPrice({ activeArticle, singleProd, displayArticle, singleProd1 });
  const priceVisible = !isPriceHidden(storeInit);
  const priceLoading = price === null && (loadingdata || isPriceloading);
  const displayPrice = priceVisible && price !== null ? [currencySymbol, formatCurrency(price)].filter(Boolean).join(" ") : null;
  const netWt = getDetailNetWeight({ isCartRestore, hasUserChangedCartMetal, initialDecodeUrl, calculatedNetWeight, displayArticle, singleProd1, singleProd });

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
  const showBreakup = priceVisible && storeInit?.IsPriceBreakUp == 1
    && (activeArticle ? activeArticle?.IsMrpBase != 1 : (singleProd ?? singleProd1)?.IsMrpBase != 1) && breakup.length > 0;

  if (loadingdata && !(decodeUrl?.b || decodeUrl?.title || decodeUrl?.a || decodeUrl?.img)) {
    return <DetailPageSkeleton showNavigation={false} />;
  }
  if (isDataFound) {
    return <Box sx={{ height: "70vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Data not Found!!</Box>;
  }

  const toggleWish = (e) => handleWishList({ ...e, target: { ...(e?.target || {}), checked: !isInWishlist } }, singleProd);
  const handleShare = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) navigator.share({ title, url }).catch(() => {});
    else navigator.clipboard?.writeText(url);
  };
  const stockLabel = stockStatus === 2 ? "In memo" : stockStatus === 1 ? "In stock" : null;
  const currentTab = tab === "care" ? "care" : tab === "breakup" && showBreakup ? "breakup" : "details";
  const description = singleProd1?.description ?? singleProd?.description;
  const netWeight = netWt != null && netWt !== "" && Number.isFinite(Number(netWt))
    ? `${Number(netWt).toFixed(3)} g` : null;
  const canCustomize = Number(storeInit?.IsProductWebCustomization) === 1;
  const hasVariantOptions = isModeKnown && Boolean(displayArticle?.ArticleId);
  const metalColorLabel = colorOpt?.metalcolorname || displayArticle?.MetalColor;
  const currentSize = sizeData || displayArticle?.Size;
  const configuration = [
    ["Metal", [metalLabel, metalColorLabel].filter(Boolean).join(" · ")],
    ["Diamond", diaLabel],
    ["Color stone", Number(storeInit?.IsCsCustomization) === 1 ? selectCsQC?.replace(",", "-") : null],
    ["Size", currentSize],
  ].filter(([, value]) => value);
  const specs = [
    ["Metal purity", metalLabel],
    ["Metal color", metalColorLabel],
    ["Diamond quality", diaLabel],
    ["Diamond origin", diaOrigin],
    ["Net weight", Number(storeInit?.IsMetalWeight) === 1 ? netWeight : null],
    ["Size", currentSize],
  ].filter(([, value]) => value);

  return (
    <main className={styles.detail}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      <DetailFrame>
        <DetailHero>
          {!derivedIsMediaReady && !media.length ? (
            <Skeleton variant="rectangular" className={styles.heroMedia} />
          ) : media.length > 0 ? (
            <Swiper modules={[Pagination]} pagination={{ clickable: true }} key={media.map((item) => item.src).join("|")}>
              {media.map((item, index) => (
                <SwiperSlide key={`${item.src}-${index}`}>
                  <button type="button" className={styles.heroMedia} aria-label={`Enlarge product media ${index + 1}`} onClick={() => HandleImageDialogOpen(index)}>
                    {item.type === "video" ? (
                      <video src={item.src} autoPlay muted loop playsInline />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.src} alt={title || "Product"} onError={(event) => {
                        const image = event.currentTarget;
                        if (!image.src.endsWith("/image-not-found.jpg")) image.src = "/image-not-found.jpg";
                      }} />
                    )}
                  </button>
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className={styles.heroMedia}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/image-not-found.jpg" alt="Product image unavailable" />
            </div>
          )}
        </DetailHero>

        <DetailContent>
          <header className={styles.summary}>
            <div className={styles.priceRow}>
              <div>
                {priceVisible && priceLoading && <Skeleton variant="rounded" width={112} height={25} />}
                {displayPrice && <Typography className={styles.detailPrice}>{displayPrice}</Typography>}
              </div>
              <div className={styles.priceActions}>
                <IconButton aria-label="Share" onClick={handleShare}>
                  <Share2 size={21} />
                </IconButton>
                <IconButton
                  aria-label="Wishlist"
                  aria-pressed={isInWishlist}
                  onClick={toggleWish}
                  disabled={isWishBtnLoading || !isWishReady || isLoading}
                >
                  {isWishBtnLoading ? <CircularProgress size={19} /> : <Heart size={21} fill={isInWishlist ? "currentColor" : "none"} />}
                </IconButton>
              </div>
            </div>
            <Typography component="h1" className={styles.detailTitle}>{title}</Typography>
            <ProductCustomizationSection
              storeInit={storeInit}
              isDesignBase={isDesignBase}
              isModeKnown={hasVariantOptions}
              designBaseInDrawer
              drawerAnchor="bottom"
              triggerClassName={styles.customizeButton}
              triggerContent={
                <>
                  <span className={styles.customizeHeader}>
                    <span>Customize design</span>
                    <ChevronRight size={19} aria-hidden="true" />
                  </span>
                  {configuration.length > 0 && (
                    <span className={styles.configuration}>
                      {configuration.map(([label, value]) => (
                        <span key={label} className={styles.configurationOption}>
                          <span>{label}</span>
                          <strong>{value}</strong>
                        </span>
                      ))}
                    </span>
                  )}
                </>
              }
              sheetClassName={styles.sheet}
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
                SizeCombo,
                SizeSorting: SizeSorting?.(SizeCombo?.rd ? [...SizeCombo.rd] : []),
                sizeData,
                onChange: handleDesignCustomChange || handleCustomChange,
                handleMetalWiseColorImg,
                handleMetalWiseColorImgWithFlag,
                showColorStoneCustomization: true,
                sheetSelect: true,
              }}
              ArticleDrawer={CustomizerDrawer}
              articleDrawerProps={{ rd1, rd2, defaultArticleId, onConfirm: handleCustomizerConfirm, loginData }}
            />
            {(articleLabel || stockLabel) && (
              <div className={styles.summaryMeta}>
                {articleLabel && <span>{articleLabel}</span>}
                {stockLabel && <span>{stockLabel}</span>}
              </div>
            )}
          </header>

          {canCustomize && !hasVariantOptions && (
            isModeKnown && !isLoading
              ? <Typography className={styles.customizationNotice}>Customization is unavailable for this design.</Typography>
              : <Skeleton variant="rounded" height={62} aria-label="Loading customization" />
          )}

            <section className={styles.panel} aria-label="Product information">
                <Tabs value={currentTab} onChange={(_, value) => setTab(value)} variant="fullWidth" className={styles.panelTabs} aria-label="Product information">
                  <Tab value="details" label="Product details" id="mobile-details-tab" aria-controls="mobile-details-panel" />
                  <Tab value="care" label="Care" id="mobile-care-tab" aria-controls="mobile-care-panel" />
                  {showBreakup && <Tab value="breakup" label="Price breakdown" id="mobile-breakup-tab" aria-controls="mobile-breakup-panel" />}
                </Tabs>
              <div
                id={`mobile-${currentTab}-panel`}
                role="tabpanel"
                aria-labelledby={`mobile-${currentTab}-tab`}
              >
                {currentTab === "details" ? (
                  <>
                    {specs.length > 0 && (
                      <dl className={styles.specGrid}>
                        {specs.map(([label, value]) => (
                          <div key={label} className={styles.spec}><dt>{label}</dt><dd>{value}</dd></div>
                        ))}
                      </dl>
                    )}
                    {description && (
                      <div className={styles.panelContent}>
                        <Typography className={styles.description}>{description}</Typography>
                      </div>
                    )}
                  </>
                ) : currentTab === "care" ? (
                  <ul className={styles.panelContent} style={{ paddingLeft: 32, margin: 0 }}>
                    {["Clean using a dry soft cloth", "Remove before entering water", "Store in an airtight pouch", "Avoid contact with perfumes and chemicals", "Remove when sleeping", "Wear regularly"].map((tip) => (
                      <Typography component="li" key={tip} className={styles.description} sx={{ mb: 1 }}>{tip}</Typography>
                    ))}
                  </ul>
                ) : (
                  <div className={styles.panelContent}>
                    {breakup.map(([label, cost]) => (
                      <Row key={label} label={label}>{[currencySymbol, formatCurrency(cost)].filter(Boolean).join(" ")}</Row>
                    ))}
                    {displayPrice && <><Divider sx={{ my: 1 }} /><Row label="Total">{displayPrice}</Row></>}
                  </div>
                )}
              </div>
            </section>
          <ProductDetailsSection
            diaList={diaList} csList={csList} rd1={rd1} rd2={rd2}
            defaultArticleId={defaultArticleId} customizationDetail={customizationDetail}
          />

          {!isLoading && isReady && typeof handleCartQtyChange === "function" && (
            <section className={`${styles.panel} ${styles.orderPanel}`} aria-label="Order preferences">
              <CartQtyRemark
                isInCart={isAddedToCart}
                quantity={cartQty}
                onQuantityChange={handleCartQtyChange}
                remark={cartRemark}
                onRemarkChange={handleCartRemarkChange}
                isSaving={isCartExtrasSaving}
              />
            </section>
          )}

          {stockItemArr?.length > 0 && stockItemArr?.[0]?.stat_code != 1005 && Number(storeInit?.IsStockWebsite) === 1 && (
            <NewStockitem stockItemArr={stockItemArr} storeInit={storeInit} loginInfo={loginData} cartArr={cartArr} check={priceVisible} handleCartandWish={handleCartandWish} />
          )}
          {storeInit?.IsProductDetailSimilarDesign == 1 && SimilarBrandArr?.length > 0 && SimilarBrandArr?.[0]?.stat_code != 1005 && (
            <ProductShelf label="Similar designs" eyebrow="CURATED FOR YOU" products={SimilarBrandArr} storeInit={storeInit} loginData={loginData} onSelect={handleMoveToDetail} />
          )}
          {recentlyViewedArr?.length > 0 && (
            <ProductShelf label="Recently viewed" eyebrow="YOUR RECENT FINDS" products={recentlyViewedArr} storeInit={storeInit} loginData={loginData} onSelect={handleMoveToDetail} />
          )}
        </DetailContent>
      </DetailFrame>

      <div className={styles.purchaseDock} aria-label="Purchase controls" role="group">
        {displayPrice && <Typography className={styles.dockPrice}>{displayPrice}</Typography>}
        {!isReady || isLoading ? (
          <Skeleton variant="rounded" height={44} sx={{ flex: 1 }} />
        ) : (
          <Button
            className={styles.buyButton}
            data-in-cart={isAddedToCart}
            disabled={isCartBtnLoading}
            onClick={() => handleCart(!isAddedToCart)}
            startIcon={isCartBtnLoading ? <CircularProgress size={16} color="inherit" /> : <ShoppingBag size={17} />}
          >
            {isAddedToCart ? "Remove from cart" : "Add to cart"}
          </Button>
        )}
      </div>

      <PreviewDialog media={media} onClose={HandleImageDialogClose} open={isImageDialogOpen} selectedIndex={SelectedImageIndex} />
    </main>
  );
};

export default MobileProductDetail;
