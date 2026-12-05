"use client";
import styles from "../MobileCatalog.module.css";
import React, { useState, useCallback, useEffect, useRef } from "react";
import { Box, Drawer, Typography } from "@mui/material";
import Cookies from "js-cookie";
import { styled } from "@mui/material/styles";
import { FormControlLabel } from "@mui/material";

import {
  useListingPage,
  getCardImageUrl,
  handleMoveToDetail as handleMoveToDetailHelper,
  resolveProductDiaCombo,
  decodeEntities,
  DynamicListPageTitleLineFunc,
} from "@/app/(core)/hooks/useListingPage";
import { formatter } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import {
  RangeFilterView,
  RangeFilterView1,
  RangeFilterView2,
  RangeFilterView3,
  PriceRangeInputs,
} from "@/app/(core)/components/product/RangeFilterViews";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";

import MobileHeader from "./MobileHeader";
import ActionIsland from "./FloatingIsland";
import ProductCard from "./ProductCard";
import ProductListSkeleton from "./ProductListSkeleton";
import { ProductListingHeaderSkeleton, CatalogToolsSkeleton } from "./ProductPageSkeleton";
import { getStorePageSize } from "@/app/(core)/utils/storeFlags";
import { getProductPrice } from "../productPrice";
import FilterSidebar from "@/app/theme/procatalog.web/product/ProductList/New/NewSideFilter";

// matches belux's CustomLabel / CustomFormControlLabel for NewSideFilter
const CustomLabel = ({ text }) => (
  <Typography sx={{ fontFamily: "sans-serif", fontSize: "14px" }}>{text}</Typography>
);
const CustomFormControlLabel = styled(FormControlLabel)(() => ({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginInline: "20px",
  fontSize: "16px",
  fontFamily: "sans-serif",
  color: "rgb(127, 125, 133)",
  paddingBlock: "5px",
  flexDirection: "row-reverse",
}));

const MobileProductListing = ({
  params,
  searchParams,
  storeinit,
  initialData,
  initialFilterData,
  listingFilterFlags,
}) => {
  const { loginUserDetail, finalId } = useStore();
  const navigate = useNextRouterLikeRR();
  const cookie = Cookies.get("visiterId");

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [ImageView, setImageView] = useState(false);

  // ── useListingPage: same master engine as beluxjewel ────────────────────
  const {
    productListData,
    setProductListData,
    isProdLoading,
    isOnlyProdLoading,
    setIsOnlyProdLoading,
    afterFilterCount,
    setAfterFilterCount,
    filterData,
    metalTypeCombo: metalType,
    diaQcCombo: diamondType,
    selectedMetalId,
    setSelectedMetalId,
    selectedDiaId,
    setSelectedDiaId,
    selectedCsId,
    setSelectedCsId,
    cartArr,
    wishArr,
    handleCartandWish,
    filterChecked,
    handleCheckboxChange,
    FilterValueWithCheckedOnly,
    handelFilterClearAll,
    anyFilterApplied,
    sliderValue, setSliderValue,
    sliderValue1, setSliderValue1,
    sliderValue2, setSliderValue2,
    sliderValue3, setSliderValue3,
    appliedRange1, setAppliedRange1,
    appliedRange2, setAppliedRange2,
    appliedRange3, setAppliedRange3,
    appliedRange4, setAppliedRange4,
    show, setShow,
    show1, setShow1,
    show2, setShow2,
    show3, setShow3,
    isReset, setIsReset,
    handleRangeFilterApi,
    handleRangeFilterApi1,
    handleRangeFilterApi2,
    handleRangeFilterApi3,
    priceRangeValue, setPriceRangeValue,
    lowestPrice, setLowestPrice,
    highestPrice, setHighestPrice,
    result,
    trend,
    detailsMenu,
    prodListType,
    currPage,
    loadMoreProducts,
    handleSortby,
  } = useListingPage({
    searchParams,
    params,
    storeinit,
    loginUserDetail,
    finalId,
    initialData,
    initialFilterData,
  });

  const handleMoveToDetail = useCallback(
    (productData) => {
      const imageUrl = getCardImageUrl(productData, storeinit);
      handleMoveToDetailHelper({
        productData,
        imageUrl,
        storeinit,
        selectedMetalId: productData?.MetalPurityid ?? productData?.Metalid ?? selectedMetalId,
        selectedDiaId: resolveProductDiaCombo(productData) ?? selectedDiaId,
        selectedCsId,
        detailsMenu,
        outputFilters: FilterValueWithCheckedOnly(),
        navigate,
      });
    },
    [storeinit, selectedMetalId, selectedDiaId, selectedCsId, detailsMenu, navigate, FilterValueWithCheckedOnly]
  );

  const isLoading = isProdLoading || isOnlyProdLoading;
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef(null);
  const loadingMoreRef = useRef(false);

  const pageSize = getStorePageSize(storeinit);
  const totalPages = Math.ceil((afterFilterCount || 0) / pageSize);

  const loadNextPage = useCallback(async () => {
    if (
      loadingMoreRef.current ||
      isLoading ||
      !productListData?.length ||
      !currPage ||
      currPage >= totalPages
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      await loadMoreProducts(currPage + 1);
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [currPage, isLoading, loadMoreProducts, productListData?.length, totalPages]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadNextPage();
      },
      { rootMargin: "500px 0px", threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextPage]);

  const handleChangeTrend = (e) => {
    const val = e?.target?.value;
    if (val) handleSortby(val);
  };

  return (
    <>
      <title>{DynamicListPageTitleLineFunc()}</title>

      {/* Mobile Header */}
      {isLoading ? <ProductListingHeaderSkeleton /> : <MobileHeader
        result={result}
        afterFilterCount={afterFilterCount || 0}
        showClearAllButton={() => anyFilterApplied}
        afterCountStatus={isLoading}
        IsBreadCumShow={productListData?.length > 0}
        menuDecode={result}
      />}

      {/* Filter Drawer — belux NewSideFilter inside MUI Drawer */}
      <Drawer
        anchor="left"
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        transitionDuration={150}
        slotProps={{ paper: { "aria-label": "Product filters" } }}
        sx={{
          "& .MuiDrawer-paper": {
            width: { xs: "100%", sm: "380px" },
            border: "none",
            boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
            backgroundColor: "#fff",
            borderRadius: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <FilterSidebar
          CustomLabel={CustomLabel}
          CustomFormControlLabel={CustomFormControlLabel}
          PriceRangeInputs={PriceRangeInputs}
          RangeFilterView1={RangeFilterView1}
          RangeFilterView2={RangeFilterView2}
          RangeFilterView3={RangeFilterView3}
          RangeFilterView={RangeFilterView}
          /* Drawer Controls */
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          /* Count */
          filterCount={afterFilterCount || 0}
          /* Core Filter Data */
          filterData={filterData}
          listingFilterFlags={listingFilterFlags}
          storeInit={storeinit}
          loginCurrency={loginUserDetail}
          formatter={formatter}
          decodeEntities={decodeEntities}
          filterChecked={filterChecked}
          /* Event Handlers */
          handleCheckboxChange={handleCheckboxChange}
          handelFilterClearAll={handelFilterClearAll}
          setIsOnlyProdLoading={setIsOnlyProdLoading}
          /* Price Range */
          priceRangeValue={priceRangeValue}
          setPriceRangeValue={setPriceRangeValue}
          lowestPrice={lowestPrice}
          highestPrice={highestPrice}
          setLowestPrice={setLowestPrice}
          setHighestPrice={setHighestPrice}
          setProductListData={setProductListData}
          setAfterFilterCount={setAfterFilterCount}
          selectedMetalId={selectedMetalId}
          selectedDiaId={selectedDiaId}
          selectedCsId={selectedCsId}
          prodListType={prodListType}
          cookie={cookie}
          isReset={isReset}
          setIsReset={setIsReset}
          /* Diamond Range */
          sliderValue={sliderValue}
          setSliderValue={setSliderValue}
          handleRangeFilterApi={handleRangeFilterApi}
          show={show}
          setShow={setShow}
          appliedRange1={appliedRange1}
          setAppliedRange1={setAppliedRange1}
          /* Net Weight Range */
          sliderValue1={sliderValue1}
          setSliderValue1={setSliderValue1}
          handleRangeFilterApi1={handleRangeFilterApi1}
          show1={show1}
          setShow1={setShow1}
          appliedRange2={appliedRange2}
          setAppliedRange2={setAppliedRange2}
          /* Gross Weight Range */
          sliderValue2={sliderValue2}
          setSliderValue2={setSliderValue2}
          handleRangeFilterApi2={handleRangeFilterApi2}
          show2={show2}
          setShow2={setShow2}
          appliedRange3={appliedRange3}
          setAppliedRange3={setAppliedRange3}
          /* Metal Wastage Range */
          sliderValue3={sliderValue3}
          setSliderValue3={setSliderValue3}
          handleRangeFilterApi3={handleRangeFilterApi3}
          show3={show3}
          setShow3={setShow3}
          appliedRange4={appliedRange4}
          setAppliedRange4={setAppliedRange4}
          isFiltering={isLoading}
          isBelow768={true}
          /* Sorting */
          sortingSelect={trend}
          handleSortby={handleSortby}
          handleChangeTrend={handleChangeTrend}
          /* Metal */
          metalType={metalType}
          setSelectedMetalId={setSelectedMetalId}
          /* Diamond */
          diamondType={diamondType}
          setSelectedDiaId={setSelectedDiaId}
        />
      </Drawer>

      {/* Product Grid — 2-col default, 1-col when ImageView */}
      <Box component="main" aria-label="Product catalog" aria-busy={isLoading || isLoadingMore} className={styles.catalog}>
        {isLoading ? (
          <ProductListSkeleton ImageView={ImageView} />
        ) : productListData.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 10, color: "#999" }}>
            <Typography>No products found.</Typography>
          </Box>
        ) : (
          <div className={`${styles.catalogGrid} ${ImageView ? styles.catalogGridWide : ""}`}>
            {productListData.map((row, idx) => {
              const price = getProductPrice(row);
              const product = price === null ? row : { ...row, UnitCostWithMarkUp: price };
              const imageUrl = getCardImageUrl(product, storeinit);
              return (
                <ProductCard
                    key={product?.ArticleNo || product?.autocode || idx}
                    productData={product}
                    handleCartandWish={handleCartandWish}
                    cartArr={cartArr}
                    wishArr={wishArr}
                    handleMoveToDetail={handleMoveToDetail}
                    selectedMetalId={selectedMetalId}
                    imageUrl={imageUrl}
                    storeInit={storeinit}
                    loginUserDetail={loginUserDetail}
                    ImageView={ImageView}
                  />
              );
            })}
          </div>
        )}

        <Box ref={loadMoreRef} sx={{ minHeight: 1, width: "100%" }} aria-hidden="true" />
        {isLoadingMore && !isLoading && (
          <Box role="status" aria-label="Loading more products" sx={{ mt: 1.5 }}>
            <ProductListSkeleton count={ImageView ? 1 : 2} ImageView={ImageView} />
          </Box>
        )}
      </Box>

      {/* Floating Filter / View Toggle */}
      {isLoading ? <CatalogToolsSkeleton /> : <ActionIsland
        imageView={ImageView}
        onChangeView={() => setImageView((view) => !view)}
        onOpenFilter={() => setIsDrawerOpen(true)}
        filterOpen={isDrawerOpen}
        hasFilters={anyFilterApplied}
        sort={trend}
        onSortChange={handleChangeTrend}
        storeInit={storeinit}
      />}
    </>
  );
};

export default MobileProductListing;
