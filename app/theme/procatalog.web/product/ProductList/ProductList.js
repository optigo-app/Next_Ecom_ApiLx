"use client";
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import "./ProductList.modul.scss";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { Button, Divider, Drawer, IconButton, PaginationItem, Skeleton, Stack, useMediaQuery, useTheme, Accordion, Box, FormControlLabel, Input, Slider, } from "@mui/material";
import Cookies from "js-cookie";
import { toast } from "react-toastify";
import {
  formatRedirectTitleLine,
  formatter,
} from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import useGlobalPreventSave from "@/app/(core)/utils/Glob_Functions/useGlobalPreventSave";
import FilterSidebar from "./New/NewSideFilter";
import ShopHeader from "./New/ShopHeader";
import JewelryProductGrid from "./New/NewProductList";
import BreadCrumbBar from "./New/BreadCrumb";
import NewPagination from "./New/NewPagination";
import NoProductFound from "./New/NoProductFound";
import { generateBreadcrumbJsonLd } from "@/app/(core)/utils/seo/seo-utils";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { usePathname, useSearchParams } from "next/navigation";
import AlbumScopeBar from "./AlbumScopeBar";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import {
  useListingPage,
  compressAndEncode,
  getCardImageUrl,
  convertUrl as convertUrlHelper,
  handleMoveToDetail as handleMoveToDetailHelper,
  resolveProductDiaCombo,
  parseRangeData,
  decodeEntities,
  BreadCumsObj,
  handleBreadcums,
  DynamicListPageTitleLineFunc,
} from "@/app/(core)/hooks/useListingPage";
import {
  RangeFilterView,
  RangeFilterView1,
  RangeFilterView2,
  RangeFilterView3,
  PriceRangeInputs,
} from "@/app/(core)/components/product/RangeFilterViews";

const CustomLabel = ({ text }) => (
  <Typography
    sx={{
      fontFamily: "sans-serif",
      fontSize: {
        xs: "14px !important",
        sm: "14px !important",
        md: "14px !important",
        lg: "13.6px !important",
        xl: "15px !important",
      },
    }}
  >
    {text}
  </Typography>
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

const ProductList = ({ storeinit, searchParams, params, initialData, initialFilterData, listingFilterFlags }) => {
  const { setCartCountNum, setWishCountNum, loginUserDetail, finalId } = useStore();
  const location = usePathname();
  let cookie = Cookies.get("visiterId");
  const navigate = useNextRouterLikeRR();
  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const isBelow768 = useMediaQuery("(max-width:768px)");
  const maxwidth464px = useMediaQuery("(max-width:464px)");
  const searchParamsHook = useSearchParams();
  const [baseUrl, setBaseUrl] = useState("");

  const [openFilter, setOpenFilter] = useState(false);
  const filter = useMediaQuery("(max-width:1400px)");
  const showFilter = useMediaQuery("(max-width:1400px) and (min-width:1000px)");

  useGlobalPreventSave();

  useEffect(() => {
    setBaseUrl(window.location.origin);
  }, []);

  const fullUrl = `${baseUrl}${location}${searchParamsHook.toString() ? `?${searchParamsHook.toString()}` : ""}`;

  const breadcrumbData = useMemo(
    () => [
      { name: "Home", url: baseUrl },
      { name: "Product", url: fullUrl },
    ],
    [baseUrl, fullUrl],
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "breadcrumbData",
        JSON.stringify(
          `${baseUrl}${window.location.pathname}${window.location.search}`,
        ),
      );
    }
  }, [baseUrl]);

  // Master Engine Hook
  const {
    productListData,
    setProductListData,
    isProdLoading,
    setIsProdLoading,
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
    sliderValue,
    setSliderValue,
    sliderValue1,
    setSliderValue1,
    sliderValue2,
    setSliderValue2,
    appliedRange1,
    setAppliedRange1,
    appliedRange2,
    setAppliedRange2,
    appliedRange3,
    setAppliedRange3,
    sliderValue3,
    setSliderValue3,
    appliedRange4,
    setAppliedRange4,
    show3,
    setShow3,
    show,
    setShow,
    show1,
    setShow1,
    show2,
    setShow2,
    isReset,
    setIsReset,
    handleRangeFilterApi,
    handleRangeFilterApi1,
    handleRangeFilterApi2,
    handleRangeFilterApi3,
    priceRangeValue,
    setPriceRangeValue,
    lowestPrice,
    setLowestPrice,
    highestPrice,
    setHighestPrice,
    result,
    trend,
    setTrend,
    detailsMenu,
    prodListType,
    currPage,
    setCurrPage,
    inputPage,
    setInputPage,
    handelPageChange,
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

  const handleChangeTrend = (event) => {
    const val = event?.target?.value;
    if (val) {
      setTrend(val);
      handleSortby(val);
    }
  };

  const IsBreadCumShow = productListData?.length > 0;
  const totalPages = Math.ceil((afterFilterCount || 0) / (storeinit?.PageSize || 1));

  const handlePageInputChange = (event) => {
    if (event.key === "Enter") {
      setProductListData([]);
      let newPage = parseInt(inputPage, 10);
      if (newPage < 1) newPage = 1;
      if (newPage > totalPages) newPage = totalPages;
      setCurrPage(newPage);
      setInputPage(newPage);
      handelPageChange("", newPage);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && Array.isArray(productListData) && productListData.length > 0) {
      try {
        const lightweightList = productListData.map((item) => ({
          autocode: item?.autocode,
          designno: item?.designno,
          TitleLine: item?.TitleLine,
          ImageExtension: item?.ImageExtension,
          ImageCount: item?.ImageCount,
          UnitCostWithMarkUp: item?.UnitCostWithMarkUp,
          Nwt: item?.Nwt,
          ArticleNo: item?.ArticleNo,
          ArticleId: item?.ArticleId,
          MetalColorid: item?.MetalColorid,
          MetalTypeId: item?.MetalTypeId || item?.MetalPurityid,
          DiamondQualityId: item?.DiamondQualityId,
          ColorStoneQualityId: item?.ColorStoneQualityId,
          ImageVideoDetail: item?.ImageVideoDetail,
        }));
        sessionStorage.setItem("procatalog_design_list", JSON.stringify(lightweightList));
      } catch (_) {}
    }
  }, [productListData]);

  const handleMoveToDetail = (productData, imageUrl) => {
    if (typeof window !== "undefined" && Array.isArray(productListData) && productListData.length > 0) {
      try {
        const lightweightList = productListData.map((item) => ({
          autocode: item?.autocode,
          designno: item?.designno,
          TitleLine: item?.TitleLine,
          ImageExtension: item?.ImageExtension,
          ImageCount: item?.ImageCount,
          UnitCostWithMarkUp: item?.UnitCostWithMarkUp,
          Nwt: item?.Nwt,
          ArticleNo: item?.ArticleNo,
          ArticleId: item?.ArticleId,
          MetalColorid: item?.MetalColorid,
          MetalTypeId: item?.MetalTypeId || item?.MetalPurityid,
          DiamondQualityId: item?.DiamondQualityId,
          ColorStoneQualityId: item?.ColorStoneQualityId,
          ImageVideoDetail: item?.ImageVideoDetail,
        }));
        sessionStorage.setItem("procatalog_design_list", JSON.stringify(lightweightList));
      } catch (_) {}
    }

    handleMoveToDetailHelper({
      productData,
      imageUrl,
      storeinit,
      selectedMetalId,
      selectedDiaId: resolveProductDiaCombo(productData) ?? selectedDiaId,
      selectedCsId,
      detailsMenu,
      outputFilters: FilterValueWithCheckedOnly(),
      navigate,
    });
  };

  const filterSidebarProps = {
    listingFilterFlags,
    CustomLabel,
    CustomFormControlLabel,
    PriceRangeInputs,
    RangeFilterView1,
    RangeFilterView2,
    RangeFilterView3,
    RangeFilterView,
    open: openFilter,
    onClose: () => setOpenFilter(false),
    filterCount: afterFilterCount || 0,
    filterData,
    storeinit,
    loginCurrency: loginUserDetail,
    formatter,
    decodeEntities,
    filterChecked,
    handleCheckboxChange,
    handelFilterClearAll,
    setIsOnlyProdLoading,
    priceRangeValue,
    setPriceRangeValue,
    lowestPrice,
    highestPrice,
    setLowestPrice,
    setHighestPrice,
    setProductListData,
    setAfterFilterCount,
    selectedMetalId,
    selectedDiaId,
    selectedCsId,
    prodListType,
    cookie,
    isReset,
    setIsReset,
    sliderValue,
    setSliderValue,
    handleRangeFilterApi,
    show,
    setShow,
    appliedRange1,
    setAppliedRange1,
    sliderValue1,
    setSliderValue1,
    handleRangeFilterApi1,
    show1,
    setShow1,
    appliedRange2,
    setAppliedRange2,
    sliderValue2,
    setSliderValue2,
    handleRangeFilterApi2,
    show2,
    setShow2,
    appliedRange3,
    setAppliedRange3,
    sliderValue3,
    setSliderValue3,
    handleRangeFilterApi3,
    show3,
    setShow3,
    appliedRange4,
    setAppliedRange4,
    isFiltering: isOnlyProdLoading || isProdLoading,
    isBelow768,
    sortingSelect: trend,
    handleSortby,
    handleChangeTrend,
    metalType,
    setSelectedMetalId,
    diamondType,
    setSelectedDiaId,
  };

  return (
    <>
      <title>{DynamicListPageTitleLineFunc()}</title>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateBreadcrumbJsonLd(breadcrumbData)),
        }}
      />
      <Box
        sx={{
          pt: 4,
          px: { xs: 1, sm: 2, md: 4 },
          background: "#fff",
          width: "100%",
          minHeight: "100vh",
          boxSizing: "border-box",
        }}
      >
        <AlbumScopeBar domain={storeinit?.domain} />
        <BreadCrumbBar
          productListData={productListData}
          decodeURIComponent={decodeURIComponent}
          IsBreadCumShow={true}
          BreadCumsObj={() => BreadCumsObj(location)}
          handleBreadcums={(mparams, isCollectionMenu) =>
            handleBreadcums({ mparams, isCollectionMenu, navigate, location })
          }
          isFiltering={isOnlyProdLoading || isProdLoading}
        />

        {/* Mobile-only: Drawer overlay */}
        {isBelow768 && (
          <Drawer
            anchor="left"
            open={openFilter}
            onClose={() => setOpenFilter(false)}
            transitionDuration={100}
            sx={{
              "& .MuiDrawer-paper": {
                width: { xs: "90%", sm: "360px" },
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
            <FilterSidebar {...filterSidebarProps} />
          </Drawer>
        )}

        <ShopHeader
          decodedSearchResult={result}
          isBelow768={isBelow768}
          sortingSelect={trend}
          handleSortby={handleSortby}
          handleChangeTrend={handleChangeTrend}
          metalType={metalType}
          selectedMetalId={selectedMetalId}
          setSelectedMetalId={setSelectedMetalId}
          diamondType={diamondType}
          selectedDiaId={selectedDiaId}
          setSelectedDiaId={setSelectedDiaId}
          setIsOnlyProdLoading={setIsOnlyProdLoading}
          onFilterToggle={() => setOpenFilter(!openFilter)}
          filterCount={afterFilterCount}
          storeinit={storeinit}
          isFiltering={isOnlyProdLoading || isProdLoading}
          anyFilterApplied={anyFilterApplied}
          handelFilterClearAll={handelFilterClearAll}
        />

        {/* Desktop: persistent sidebar + products side by side */}
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            gap: 2.5,
          }}
        >
          {/* Persistent Sidebar — desktop only */}
          {!isBelow768 && (
            <Box
              sx={{
                width: "260px",
                flexShrink: 0,
                height: "100vh",
                position: "sticky",
                top: 0,
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#f7f7f7",
                overflow: "hidden",
              }}
            >
              <FilterSidebar {...filterSidebarProps} isInline />
            </Box>
          )}

          {/* Product Grid */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <JewelryProductGrid
              productListData={productListData}
              isFiltering={isOnlyProdLoading || isProdLoading}
              handleMoveToDetail={handleMoveToDetail}
              showFilter={showFilter}
              filter={filter}
              filterData={filterData}
              handleCartandWish={handleCartandWish}
              cartArr={cartArr}
              wishArr={wishArr}
              storeinit={storeinit}
              loginUserDetail={loginUserDetail}
            />

            {storeinit?.IsProductListPagination == 1 &&
              Math.ceil(afterFilterCount / storeinit.PageSize) > 1 && (
                <NewPagination
                  currentPage={currPage}
                  totalItems={afterFilterCount}
                  itemsPerPage={storeinit.PageSize}
                  onPageChange={handelPageChange}
                  inputPage={inputPage}
                  setInputPage={setInputPage}
                  handlePageInputChange={handlePageInputChange}
                  maxwidth464px={maxwidth464px}
                  totalPages={totalPages}
                  currPage={currPage}
                  isShowButton={false}
                />
              )}
          </Box>
        </Box>
      </Box>
    </>
  );
};

export default ProductList;
