"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Cookies from "js-cookie";
import { useMediaQuery } from "@mui/material";
import Pako from "pako";
import { SingleArticleProdListAPI } from "@/app/(core)/utils/API/ArticleSingleProdListAPI/ArticleSingleProdListAPI";
import { getSizeData } from "@/app/(core)/utils/API/CartAPI/GetCategorySizeAPI";
import { MetalTypeComboAPI } from "@/app/(core)/utils/API/Combo/MetalTypeComboAPI";
import { DiamondQualityColorComboAPI } from "@/app/(core)/utils/API/Combo/DiamondQualityColorComboAPI";
import { MetalColorCombo } from "@/app/(core)/utils/API/Combo/MetalColorCombo";
import { ColorStoneQualityColorComboAPI } from "@/app/(core)/utils/API/Combo/ColorStoneQualityColorComboAPI";
import { trackAlbumAction } from "@/app/(core)/utils/API/Album/albumTracker";
import { CartAndWishListAPI } from "@/app/(core)/utils/API/CartAndWishList/CartAndWishListAPI";
import { RemoveCartAndWishAPI } from "@/app/(core)/utils/API/RemoveCartandWishAPI/RemoveCartAndWishAPI";
import { updateQuantity } from "@/app/(core)/utils/API/CartAPI/QuantityAPI";
import { handleProductRemark } from "@/app/(core)/utils/API/CartAPI/ProductRemarkAPIData";
import { toast } from "react-toastify";
import {
  getCartWishKey,
  getDesignBaseCartWishKey,
} from "@/app/(core)/utils/API/GetCount/GetCountAPI";
import { formatRedirectTitleLine, formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import { StockItemApi } from "@/app/(core)/utils/API/StockItemAPI/StockItemApi";
import { DesignSetListAPI } from "@/app/(core)/utils/API/DesignSetListAPI/DesignSetListAPI";
import { SaveWebsiteAnalytics } from "@/app/(core)/utils/API/SaveWebsiteAnalytics/SaveWebsiteAnalytics";
import { saveRecentlyViewedDesign, fetchRecentlyViewedDesigns, resolveCurrentCustomerId } from "@/app/(core)/utils/sqlite/recentlyViewedActions";
import useGlobalPreventSave from "@/app/(core)/utils/Glob_Functions/useGlobalPreventSave";
import { useBroadcaster } from "@/app/(core)/contexts/BoardCastContext";
import { useSyncDataStore } from "@/app/(core)/hooks/useStore";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useMaster } from "@/app/(core)/contexts/MasterProvider";
import { resolveDiamondPriceSelection } from "@/app/(core)/utils/product/diamondPriceList";
import { useImageZoom } from "@/app/(core)/hooks/UseImageZoom";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import { usePathname } from "next/navigation";
import { ParseAndDecodeSearchParams } from "@/app/(core)/utils/GlobalFunctions/Parser";
import { getSession } from "@/app/(core)/utils/FetchSessionData";
import { decodeAndDecompress } from "@/app/(core)/utils/seo/seo-utils";
import { convertNetWeightByMetal } from "@/app/(core)/utils/product/metalWeightConversion";
import { getSolitairePayload } from "@/app/(core)/utils/product/solitaireCustomization";
import { clampProductQuantity } from "@/app/(core)/utils/product/productQuantity";

const imageNotFound = "/image-not-found.jpg";
const noImageFound = imageNotFound;

export function useProductDetail({ storeinit, searchParams, params }) {
  const {
    setCartCountNum,
    setWishCountNum,
    loginUserDetail,
    cartArr: storeCartArr,
    wishArr: storeWishArr,
    setCartArr: setStoreCartArr,
    setWishArr: setStoreWishArr,
    fetchGetCountData: storeFetchGetCountData,
    cartAndWishListRd1,
  } = useStore();
  const { diamondPriceGroups } = useMaster();

  const unwrappedSearchParams = (searchParams && typeof searchParams.then === "function")
    ? React.use(searchParams)
    : searchParams;
  const rawProductPayload = unwrappedSearchParams?.p ||
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("p")
      : null);

  const initialDecodeUrl = useMemo(() => {
    if (rawProductPayload) {
      const decompressed = decodeAndDecompress(rawProductPayload);
      console.log("[PRODUCT DETAIL LOG] decompressed from rawP:", decompressed);
      if (decompressed) return decompressed;
    }
    const result = ParseAndDecodeSearchParams(unwrappedSearchParams);
    const navVal = result[0]?.split("=")[1];
    const decompressed = decodeAndDecompress(navVal);
    console.log("[PRODUCT DETAIL LOG] decompressed from searchParams:", decompressed);
    return decompressed;
  }, [rawProductPayload, unwrappedSearchParams]);

  // Cart detail navigation carries a normalized IsDesignBaseWeb hint derived
  // from DesignId; IsCustomize is a separate cart editor mode flag.
  const isDesignBaseCartFlow =
    Number(initialDecodeUrl?.fromCart) === 1 &&
    Number(initialDecodeUrl?.IsDesignBaseWeb) === 1;

  const hasPreHydratedData = Boolean(
    initialDecodeUrl?.b ||
    initialDecodeUrl?.title ||
    initialDecodeUrl?.a ||
    initialDecodeUrl?.img ||
    initialDecodeUrl?.ArticleNo
  );

  const initialMockProd = useMemo(() => {
    if (hasPreHydratedData) {
      const loginInfo = getSession("loginUserDetail");
      return {
        TitleLine: initialDecodeUrl.title || initialDecodeUrl.ArticleNo || initialDecodeUrl.b || "",
        Nwt: initialDecodeUrl.nwt ? parseFloat(initialDecodeUrl.nwt) : 0,
        NetWeight: initialDecodeUrl.nwt ? parseFloat(initialDecodeUrl.nwt) : 0,
        UnitCostWithMarkUp: initialDecodeUrl.price ? parseFloat(initialDecodeUrl.price) : 0,
        UnitCostWithmarkup: initialDecodeUrl.price ? parseFloat(initialDecodeUrl.price) : 0,
        TotalUnitCost: initialDecodeUrl.price ? parseFloat(initialDecodeUrl.price) : 0,
        ArticleNo: initialDecodeUrl.ArticleNo ?? "",
        designno: initialDecodeUrl.b ?? "",
        autocode: initialDecodeUrl.a ?? "",
        ImageExtension: "webp",
        ImageCount: 1,
        MetalColorid: initialDecodeUrl?.metalColorId ?? loginUserDetail?.MetalColorId ?? loginInfo?.MetalColorId,
        ImageVideoDetail: initialDecodeUrl.mediaDet ?? "0",
      };
    }
    return {};
  }, [initialDecodeUrl, hasPreHydratedData, loginUserDetail]);

  const [maxWidth1400, setMaxWidth1400] = useState(false);
  const [maxWidth1000, setMaxWidth1000] = useState(false);
  const [decodeUrl, setDecodeUrl] = useState(initialDecodeUrl || {});
  const [storeInit, setStoreInit] = useState(storeinit || {});
  const [loginData, setLoginData] = useState({});
  const [sizeData, setSizeData] = useState();
  const [singleProd, setSingleProd] = useState(initialMockProd);
  const [singleProd1, setSingleProd1] = useState(initialMockProd);
  const [diaList, setDiaList] = useState([]);
  const [csList, setCsList] = useState([]);
  const [netWTData, setnetWTData] = useState([]);
  const [metalDensities, setMetalDensities] = useState([]);
  const [metalDensityLoaded, setMetalDensityLoaded] = useState(false);
  const [calculatedNetWeight, setCalculatedNetWeight] = useState(null);
  const [hasUserChangedCartMetal, setHasUserChangedCartMetal] = useState(false);
  const [SizeCombo, setSizeCombo] = useState([]);
  const [metalTypeCombo, setMetalTypeCombo] = useState([]);
  const [metalType, setMetalType] = useState();
  const [isImageload, setIsImageLoad] = useState(true);
  const [IIIisImageload, setIIIIsImageLoad] = useState(false);
  const [metalColor, setMetalColor] = useState();
  const [selectDiaQc, setSelectDiaQc] = useState();
  const [designDiamondChoice, setDesignDiamondChoice] = useState(null);
  const [showtDiaQc, setShowDiaQc] = useState();
  const [diaQcCombo, setDiaQcCombo] = useState([]);
  const [csQcCombo, setCsQcCombo] = useState([]);
  const [selectCsQC, setSelectCsQC] = useState();
  const [metalWiseColorImg, setMetalWiseColorImg] = useState([]);
  const [metalColorCombo, setMetalColorCombo] = useState([]);
  const [isPriceloading, setisPriceLoading] = useState(hasPreHydratedData ? false : true);
  const [selectedThumbImg, setSelectedThumbImg] = useState({});
  const [pdThumbImg, setPdThumbImg] = useState([]);
  const [thumbImgIndex, setThumbImgIndex] = useState();
  const [pdVideoArr, setPdVideoArr] = useState([]);
  const [addToCardFlag, setAddToCartFlag] = useState(null);
  const [wishListFlag, setWishListFlag] = useState(null);
  const [isCartBtnLoading, setIsCartBtnLoading] = useState(false);
  const [isWishBtnLoading, setIsWishBtnLoading] = useState(false);
  const [isDataFound, setIsDataFound] = useState(false);
  const [pdLoadImage, setPdLoadImage] = useState(false);
  const location = usePathname();
  const [loadedDetailRoute, setLoadedDetailRoute] = useState(null);
  const isInitialVariantLoading =
    loadedDetailRoute?.location !== location || loadedDetailRoute?.payload !== rawProductPayload;
  const [recentlyViewedArr, setRecentlyViewedArr] = useState([]);
  const [imageSrc, setImageSrc] = useState(initialDecodeUrl?.img || "");
  const [filterData, setFilterData] = useState([]);
  const [showPlaceholder, setShowPlaceholder] = useState(false);
  const { imageRefs, handleMouseMove, handleMouseLeave } = useImageZoom(2.2);
  const netWeightConversionBaseRef = useRef(null);
  const [selectedMetalColor, setSelectedMetalColor] = useState(() => {
    // Initialize from URL's metalColorId immediately so ProdCardImageFunc always uses
    // the correct color from the very first render — prevents the Yellow flash
    if (initialDecodeUrl?.metalColorId) {
      const mtColorLocal = getSession("MetalColorCombo") || [];
      const matchedObj = mtColorLocal.find(
        (ele) => Number(ele.id) === Number(initialDecodeUrl.metalColorId)
      );
      return matchedObj?.colorcode || undefined;
    }
    return undefined;
  });
  const getBreadCrumData = getSession("breadcrumbData");
  const [isMediaReady, setIsMediaReady] = useState(false);
  const [mediaBuildDone, setMediaBuildDone] = useState(false);
  // Article-level combination data (all articles for this design)
  const [rd1Data, setRd1Data] = useState([]);
  const [rd2Data, setRd2Data] = useState([]);
  const [customizationDetail, setCustomizationDetail] = useState(null);
  const [confirmedSolitaire, setConfirmedSolitaire] = useState(null);
  const solitaireProduct = initialDecodeUrl?.b || initialDecodeUrl?.a;
  const solitaireSelection = confirmedSolitaire?.product === solitaireProduct
    ? confirmedSolitaire?.selection
    : undefined;
  const updateSolitaireSelection = (selection) => setConfirmedSolitaire({ product: solitaireProduct, selection });
  // Default ArticleId passed from product listing page via URL param.
  // Declare it before effects that use it during hook initialization.
  const [defaultArticleId, setDefaultArticleId] = useState(() => {
    const id = initialDecodeUrl?.ArticleId;
    return id ? parseInt(id, 10) : null;
  });
  // Per-article cart/wishlist status map: { [ArticleId]: { IsInCart, IsInWish, CartId } }
  const [rd1CartMap, setRd1CartMap] = useState({});
  const Navigate = useNextRouterLikeRR();
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [SelectedImageIndex, setSelectedImageIndex] = useState(null);
  const { broadcast } = useBroadcaster(); // Get the broadcaster
  const lastSyncData = useSyncDataStore((s) => s.syncData);

  useGlobalPreventSave();

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowPlaceholder(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // ── Customer-Wise SQLite Recently Viewed Designs ─────────────────────────
  const lastRecentlyViewedKeyRef = useRef(null);
  const analyticsSentKeyRef = useRef(null);

  useEffect(() => {
    const activeDesignNo = singleProd?.designno || initialDecodeUrl?.b || initialMockProd?.designno;
    const activeAutoCode = singleProd?.autocode || initialDecodeUrl?.a || initialMockProd?.autocode;
    const customerId = resolveCurrentCustomerId(loginUserDetail);

    if (!activeDesignNo || !customerId) return;

    const viewKey = `${customerId}:${activeDesignNo}`;
    if (lastRecentlyViewedKeyRef.current === viewKey) return;
    lastRecentlyViewedKeyRef.current = viewKey;

    saveRecentlyViewedDesign({
      customerId,
      designno: activeDesignNo,
      autocode: activeAutoCode,
      loginUserDetail,
    })
      .then(() => {
        return fetchRecentlyViewedDesigns({
          customerId,
          currentDesignno: activeDesignNo,
          loginUserDetail,
          storeInit: storeinit || storeInit,
        });
      })
      .then((recentList) => {
        if (Array.isArray(recentList)) {
          setRecentlyViewedArr(recentList);
        }
      })
      .catch((err) => console.warn("[RecentlyViewed] SQLite error:", err));
  }, [singleProd?.designno, initialDecodeUrl?.b, initialMockProd?.designno, loginUserDetail]);

  useEffect(() => {
    if (initialDecodeUrl && Object.keys(initialDecodeUrl).length > 0) {
      try {
        // ── Resolve metal color from URL parameters (initialDecodeUrl) ─────────
        let sessionColorCode = null;
        if (initialDecodeUrl?.img && initialDecodeUrl.img.includes("~")) {
          const parts = initialDecodeUrl.img.split("~");
          if (parts.length >= 3) {
            const rawColor = parts[2].split(".")[0];
            if (rawColor) sessionColorCode = rawColor;
          }
        }
        // Resolve from the product's actual metal color id (most reliable — not filter metal type)
        if (!sessionColorCode && initialDecodeUrl?.metalColorId) {
          const mtColorLocal = getSession("MetalColorCombo") || [];
          const matchedObj = mtColorLocal.find(ele => Number(ele.id) === Number(initialDecodeUrl.metalColorId));
          if (matchedObj?.colorcode) sessionColorCode = matchedObj.colorcode;
        }

        // ── Path B: l+count based pre-load (FGStore pattern) ──────────────────
        const { b, l, count } = initialDecodeUrl;
        if (!initialDecodeUrl.mediaDet || initialDecodeUrl.mediaDet === "0") {
          if (b) {
            const cdnThumb = storeinit?.CDNDesignImageFolThumb || storeInit?.CDNDesignImageFolThumb;
            const cdnFol = storeinit?.CDNDesignImageFol || storeInit?.CDNDesignImageFol;
            if (cdnThumb) {
              const numCount = (count && Number(count) > 0) ? Number(count) : 1;
              const ext = l || "webp";
              const hasColorInImg = Boolean(
                initialDecodeUrl?.img &&
                sessionColorCode &&
                initialDecodeUrl.img.toLowerCase().includes(`~${sessionColorCode.toLowerCase()}.`)
              );
              const thumbPath = Array.from({ length: numCount }, (_, i) => {
                const suffix = (sessionColorCode && hasColorInImg)
                  ? `${b}~${i + 1}~${sessionColorCode}`
                  : `${b}~${i + 1}`;
                return {
                  thumbImageUrl: `${cdnThumb}${suffix}.jpg`,
                  originalImageExtension: ext,
                };
              });
              setPdThumbImg(thumbPath);
              setThumbImgIndex(0);

              const mainSuffix = (sessionColorCode && hasColorInImg)
                ? `${b}~1~${sessionColorCode}`
                : `${b}~1`;
              const mainUrl = initialDecodeUrl?.img || `${cdnFol}${mainSuffix}.${ext}`;
              if (!imageSrc) setImageSrc(mainUrl);
            }
          }
          return;
        }

        // ── Path A: mediaDet-based pre-load ───────────────────────────────────
        // NOTE: do NOT call setMediaBuildDone here — ProdCardImageFunc owns that
        // gate once singleProd is loaded with authoritative MetalColorid.
        const mediaDet = initialDecodeUrl.mediaDet;
        const parsed = typeof mediaDet === "string" ? JSON.parse(mediaDet) : mediaDet;
        if (!Array.isArray(parsed) || parsed.length === 0) return;

        const baseImageCDN = storeinit?.CDNDesignImageFol || storeInit?.CDNDesignImageFol;
        const baseThumbCDN = storeinit?.CDNDesignImageFolThumb || storeInit?.CDNDesignImageFolThumb;
        const baseVideoCDN = storeinit?.CDNVPath || storeInit?.CDNVPath;
        if (!baseImageCDN) return;

        const normalImages = parsed.filter((item) => Number(item?.TI) === 1);
        const colorImages = parsed.filter((item) => Number(item?.TI) === 2);
        const normalVideos = parsed.filter((item) => Number(item?.TI) === 3);
        const colorVideos = parsed.filter((item) => Number(item?.TI) === 4);

        const colorCode = sessionColorCode;

        const resolvedImages = [];

        if (colorImages.length > 0 && colorCode) {
          colorImages.forEach((img) => {
            if (img.CN === colorCode) {
              const thumbUrl = `${baseThumbCDN}${initialDecodeUrl.b}~${img.Nm}~${colorCode}.jpg`;
              resolvedImages.push({
                thumbImageUrl: thumbUrl,
                originalImageExtension: img.Ex || "webp",
              });
            }
          });
        }

        if (resolvedImages.length === 0 && normalImages.length > 0) {
          normalImages.forEach((img) => {
            const thumbUrl = `${baseThumbCDN}${initialDecodeUrl.b}~${img.Nm}.jpg`;
            resolvedImages.push({
              thumbImageUrl: thumbUrl,
              originalImageExtension: img.Ex || "webp",
            });
          });
        }

        if (resolvedImages.length > 0) {
          setPdThumbImg(resolvedImages);
          setThumbImgIndex(0);
        }

        const resolvedVideos = [];
        if (colorVideos.length > 0 && colorCode && baseVideoCDN) {
          colorVideos.forEach((vid) => {
            if (vid.CN === colorCode) {
              resolvedVideos.push(
                `${baseVideoCDN}${initialDecodeUrl.b}~${vid.Nm}~${colorCode}.${vid.Ex || "mp4"}`
              );
            }
          });
        }

        normalVideos.forEach((vid) => {
          if (baseVideoCDN) {
            resolvedVideos.push(
              `${baseVideoCDN}${initialDecodeUrl.b}~${vid.Nm}.${vid.Ex || "mp4"}`
            );
          }
        });

        if (resolvedVideos.length > 0) {
          setPdVideoArr(resolvedVideos);
        }
      } catch (e) {
        console.error("Error pre-populating media:", e);
      }
    }
  }, [initialDecodeUrl, storeinit, storeInit]);

  let cookie = Cookies.get("visiterId");

  const [loadingdata, setloadingdata] = useState(hasPreHydratedData ? false : true);
  const [SimilarBrandArr, setSimilarBrandArr] = useState([]);
  const [designSetList, setDesignSetList] = useState();
  const [stockItemArr, setStockItemArr] = useState([]);
  const [cartArr, setCartArr] = useState({});

  let maxWidth1400pxAndMinWidth1000px = useMediaQuery(
    "(max-width: 1400px) and (min-width: 1000px)",
  );
  let maxWidth1400px = useMediaQuery("(max-width:1400px)");
  let maxWidth1000px = useMediaQuery("(max-width:1000px)");
  useEffect(() => {
    const handleMax1400px = () => {
      if (maxWidth1400pxAndMinWidth1000px) {
        setMaxWidth1400(true);
      } else {
        setMaxWidth1400(false);
      }
    };

    const handleMax1000px = () => {
      if (maxWidth1000px) {
        setMaxWidth1000(true);
        setMaxWidth1400(false);
      } else {
        setMaxWidth1000(false);
      }
    };

    handleMax1400px();
    handleMax1000px();

    // const getDiamonddata = sessionStorage.getItem
  }, [maxWidth1400px, maxWidth1000px]);

  const getDynamicImages = (designno, extension) => {
    const getDesignImageFol = storeInit?.CDNDesignImageFol;
    const url = `${getDesignImageFol}${designno}~1.${extension}`;
    return url;
  };

  const hasValidData = singleProd1 && Object.keys(singleProd1).length > 0;
  const product = hasValidData ? singleProd1 : singleProd;

  // Dynamic Product Schema for Rich Results (Price, Availability, etc.)
  const productSchema = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product?.TitleLine || product?.designno,
    image: pdThumbImg?.map((img) => img.thumbImageUrl) || [],
    description: product?.description || "High-quality jewelry",
    sku: product?.designno,
    brand: {
      "@type": "Brand",
      name: storeInit?.BrowserTitle || "Jewelry Store",
    },
    offers: {
      "@type": "Offer",
      url: typeof window !== "undefined" ? window.location.href : "",
      priceCurrency:
        loginData?.CurrencyCode || storeInit?.CurrencyCode || "USD",
      price: product?.UnitCostWithMarkUp || 0,
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  const [filteredVideos, setFilteredVideos] = useState([]);

  useEffect(() => {
    if (!pdVideoArr) return;

    // Normal videos: filename has exactly 2 parts (designno~slot.ext) — no color suffix
    const noColorVideos = pdVideoArr.filter((url) => {
      const parts = url.split("~");
      return parts.length === 2;
    });

    if (!selectedMetalColor) {
      // No color selected yet — show only normal (non-color) videos
      setFilteredVideos(noColorVideos);
      return;
    }

    // Color selected — try to find matching color videos
    const colorMatched = pdVideoArr.filter((url) => {
      const parts = url.split("~");
      const colorPart = parts[2]?.split(".")[0];
      return colorPart?.toLowerCase().trim() === selectedMetalColor.toLowerCase().trim();
    });

    if (colorMatched.length > 0) {
      setFilteredVideos(colorMatched);
    } else {
      // No color match — fall back to normal videos
      setFilteredVideos(noColorVideos);
    }
  }, [pdVideoArr, selectedMetalColor]);

  // API Integration

  const [isExpanded, setIsExpanded] = useState(false);

  const toggleText = () => {
    setIsExpanded((prevState) => !prevState);
  };

  const [isClamped, setIsClamped] = useState(false);

  const descriptionRef = useRef(null);
  const descriptionText = singleProd1?.description ?? singleProd?.description;

  useEffect(() => {
    setIsClamped(false);
    setIsExpanded(false);

    const checkTextOverflow = () => {
      const descriptionElement = descriptionRef.current;
      if (descriptionElement) {
        const isOverflowing =
          descriptionElement.scrollHeight > descriptionElement.clientHeight;
        setIsClamped(isOverflowing);
      }
    };

    checkTextOverflow();

    window.addEventListener("resize", checkTextOverflow);
    return () => {
      window.removeEventListener("resize", checkTextOverflow);
    };
  }, [descriptionText, descriptionRef]);

  useEffect(() => {
    setIsClamped(false);
    setIsExpanded(false);
  }, [location, searchParams]);

  const mTypeLocal = getSession("metalTypeCombo");
  const diaQcLocal = getSession("diamondQualityColorCombo");
  const csQcLocal = getSession("ColorStoneQualityColorCombo");
  const mtColorLocal = getSession("MetalColorCombo");

  useEffect(() => {
    if (metalTypeCombo.length) {
      const selectedArticle =
        rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
        customizationDetail ||
        rd1Data?.[0];
      const isDesignBaseArticle =
        isDesignBaseCartFlow || Number(selectedArticle?.IsDesignBaseWeb) === 1;
      const cartMetalType = Number(initialDecodeUrl?.fromCart) === 1
        ? metalTypeCombo.find(
            (ele) => String(ele?.metaltype ?? "").trim().toLowerCase() ===
              String(initialDecodeUrl?.metalTypeName ?? "").trim().toLowerCase(),
          )?.metaltype || metalTypeCombo.find(
            (ele) => Number(ele?.Metalid) === Number(initialDecodeUrl?.m),
          )?.metaltype || initialDecodeUrl?.metalTypeName
        : null;
      const mtType = cartMetalType || (selectedArticle?.MetalType
        ? selectedArticle.MetalType
        : metalTypeCombo.find(
            (ele) => Number(ele?.Metalid) === Number(singleProd?.MetalPurityid),
          )?.metaltype);
      setMetalType(mtType);
    }
    if (metalColorCombo.length) {
      const requestedColorId = initialDecodeUrl?.metalColorId ?? initialDecodeUrl?.i;
      const requestedColor = Number(initialDecodeUrl?.fromCart) === 1
        ? metalColorCombo.find(
            (ele) => String(ele?.metalcolorname ?? "").trim().toLowerCase() ===
              String(initialDecodeUrl?.metalColorName ?? "").trim().toLowerCase(),
          )?.colorcode
        : null;
      const defaultArticleRow =
        rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
        customizationDetail ||
        rd1Data?.[0];
      const articleColor =
        Number(initialDecodeUrl?.fromCart) === 1 || !defaultArticleRow
          ? null
          : metalColorCombo.find(
              (ele) =>
                Number(ele?.id) === Number(defaultArticleRow?.MetalColorId) ||
                (defaultArticleRow?.MetalColor &&
                  String(ele?.metalcolorname ?? "").trim().toLowerCase() ===
                    String(defaultArticleRow.MetalColor).trim().toLowerCase()),
            )?.colorcode;
      const getCurrentMetalColor =
        requestedColor ||
        articleColor ||
        metalColorCombo.find(
          (ele) => Number(ele?.id) === Number(requestedColorId),
        )?.colorcode ||
        mtColorLocal.find(
          (ele) => Number(ele?.id) === Number(singleProd?.MetalColorid),
        )?.colorcode;
      setMetalColor(getCurrentMetalColor);
      if (getCurrentMetalColor) setSelectedMetalColor(getCurrentMetalColor);
    }
  }, [singleProd, metalTypeCombo, metalColorCombo, rd1Data, defaultArticleId, customizationDetail, initialDecodeUrl, isDesignBaseCartFlow]);

  // useEffect(() => {
  //   const isInCart = singleProd?.IsInCart === 0 ? false : true;
  //   setAddToCartFlag(isInCart);
  // }, [singleProd])

  useEffect(() => {
    const activeProd =
      singleProd1 && Object.keys(singleProd1).length > 0
        ? singleProd1
        : singleProd;

    if (activeProd && activeProd.autocode) {
      setAddToCartFlag(activeProd.IsInCart === 1);
    } else {
      setAddToCartFlag(null);
    }
  }, [singleProd, singleProd1]);

  // Reset optimistic flags when the active article changes so rd1CartMap is consulted
  useEffect(() => {
    setAddToCartFlag(null);
    setWishListFlag(null);
  }, [customizationDetail?.ArticleId]);

  // Album view count: log each distinct article viewed on detail (deduped inside the tracker)
  useEffect(() => {
    const articleNo = customizationDetail?.ArticleNo || singleProd?.ArticleNo;
    const autocode = customizationDetail?.autocode || singleProd?.autocode;
    if (!articleNo || !autocode) return;
    trackAlbumAction(
      "view",
      { autocode, designno: singleProd?.designno, ArticleNo: articleNo, StockBarcode: customizationDetail?.StockBarcode || singleProd?.StockBarcode },
      { loginInfo: loginUserDetail },
    );
  }, [customizationDetail?.ArticleNo, customizationDetail?.autocode, singleProd?.ArticleNo, singleProd?.autocode, singleProd?.designno, loginUserDetail?.isalbumlogin]);

  const isDesignBaseWeb =
    rd1Data?.length > 0 &&
    (isDesignBaseCartFlow ||
      Number((customizationDetail ?? rd1Data[0])?.IsDesignBaseWeb) === 1);

  const diamondChoiceKey = JSON.stringify([location, rawProductPayload, defaultArticleId]);
  const defaultDiamond = rd2Data.find((stone) =>
    String(stone.ArticleId) === String(defaultArticleId) && Number(stone.StoneTypeid) === 1);
  const [defaultQuality, defaultColor] = String(selectDiaQc ?? "").split(",");
  const restoredDiamond = Number(initialDecodeUrl?.fromCart) === 1 && initialDecodeUrl?.d;
  const designDiamond = isDesignBaseWeb && !isInitialVariantLoading &&
    Number(storeInit?.IsDiamondCustomization) === 1 && Number(singleProd?.IsMrpBase) !== 1
    ? resolveDiamondPriceSelection(diamondPriceGroups, designDiamondChoice?.key === diamondChoiceKey
      ? designDiamondChoice
      : {
          originId: restoredDiamond ? undefined : defaultDiamond?.MaterialTypeId,
          originName: restoredDiamond ? undefined : defaultDiamond?.MaterialTypeName,
          qualityValue: initialDecodeUrl?.d || customizationDetail?.DiaQCid,
          qualityName: defaultQuality,
          colorName: defaultColor,
        })
    : null;
  const changeDesignDiamond = (originId, qualityValue) => {
    setDesignDiamondChoice({ key: diamondChoiceKey, originId, qualityValue });
  };

  // ── Cart quantity / remark (product detail) ──────────────────────────────
  // Seeded from GetCount rd1 (Quantity / Remarks) so refresh & navigation keep
  // the values. Before the item is in the cart they are held locally and sent
  // with ADDTOCART; once in the cart edits call the Quantity / Remark APIs.
  const [cartQty, setCartQty] = useState(1);
  // `cartRemark` state only feeds the field's initial/external value; user
  // edits live in `cartRemarkRef` so typing never re-renders this page.
  const [cartRemark, setCartRemark] = useState("");
  const cartRemarkRef = useRef("");
  const [isCartExtrasSaving, setIsCartExtrasSaving] = useState(false);
  const hadCartRowRef = useRef(false);
  // Last values known to be on the server for the active variant (used to skip
  // no-op calls and to revert on failure).
  const syncedQtyRef = useRef(1);
  const syncedRemarkRef = useRef("");
  // Pending debounced saves: { timer, target, variantKey }
  const qtySaveRef = useRef({ timer: null, target: null, variantKey: "" });
  const remarkSaveRef = useRef({ timer: null, target: null, variantKey: "" });
  const variantKeyRef = useRef("");

  const normCartCode = (v) => {
    if (v == null) return "";
    const s = String(v).trim();
    return s !== "" && !isNaN(s) ? String(Number(s)) : s;
  };
  const normCartText = (v) => String(v ?? "").trim().toLowerCase();

  const getActiveCartIdentity = () => {
    const art =
      customizationDetail ||
      rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
      rd1Data?.[0] ||
      {};
    return {
      art,
      autocode: normCartCode(art?.autocode || singleProd1?.autocode || singleProd?.autocode),
      articleNo: normCartText(art?.ArticleNo || singleProd1?.ArticleNo || singleProd?.ArticleNo),
      articleId: art?.ArticleId || defaultArticleId || singleProd1?.ArticleId || singleProd?.ArticleId,
    };
  };

  // Finds the cart row (GetCount rd1 row or GetCart_Details row) that belongs
  // to the variant currently shown on the detail page.
  const matchActiveCartRow = (rows = []) => {
    const { art, autocode, articleNo } = getActiveCartIdentity();
    if (!autocode || !Array.isArray(rows)) return null;
    let list = rows.filter((r) => normCartCode(r?.autocode) === autocode);
    if (!list.length) return null;

    if (isDesignBaseWeb) {
      // Strict: a cart row only belongs to this page if every known selection
      // matches. No match means this exact configuration is not in the cart.
      const narrow = (pred) => {
        list = list.filter(pred);
      };
      const [selDiaQuality = "", selDiaColor = ""] = String(selectDiaQc ?? "").split(",");
      const diaOption = designDiamond?.quality ?? (selDiaQuality
        ? diaQcCombo?.find(
            (e) => e?.Quality == selDiaQuality && e?.color == selDiaColor,
          )
        : undefined);
      const metalId =
        metalTypeCombo?.find((e) => normCartText(e?.metaltype) === normCartText(metalType))?.Metalid ??
        art?.MetalTypeId ??
        art?.Metalid;
      const colorId =
        metalColorCombo?.find(
          (e) =>
            normCartText(e?.colorcode) === normCartText(metalColor) ||
            normCartText(e?.metalcolorname) === normCartText(metalColor),
        )?.id ?? art?.MetalColorId;
      if (metalId != null) narrow((r) => String(r?.metaltypeid ?? r?.MetalTypeId ?? "") === String(metalId));
      if (colorId != null) narrow((r) => String(r?.metalcolorid ?? r?.MetalColorId ?? "") === String(colorId));
      if (diaOption) {
        narrow(
          (r) =>
            String(r?.diamondqualityid ?? r?.DiamondQualityId ?? 0) === String(diaOption.QualityId ?? 0) &&
            String(r?.diamondcolorid ?? r?.DiamondColorId ?? 0) === String(diaOption.ColorId ?? 0),
        );
      }
      if (designDiamond) {
        narrow((row) => row.DiamondTypeId == null ||
          String(row.DiamondTypeId) === designDiamond.origin.value);
      }
      if (sizeData) {
        narrow(
          (r) => normCartText(r?.DesignSize ?? r?.Size) === normCartText(sizeData),
        );
      }
      return list[0] ?? null;
    }

    return (
      list.find((r) => articleNo && normCartText(r?.ArticleNo) === articleNo) ||
      list.find((r) => !normCartText(r?.ArticleNo)) ||
      (articleNo ? null : list[0]) ||
      null
    );
  };

  const activeCartRow = matchActiveCartRow(
    (cartAndWishListRd1 || []).filter((r) => Number(r?.IsWishList) === 0),
  );
  const activeCartRowSig = activeCartRow
    ? `${normCartCode(activeCartRow.autocode)}|${normCartText(activeCartRow.ArticleNo)}|${activeCartRow.Quantity ?? ""}|${activeCartRow.Remarks ?? ""}`
    : "";
  // Identifies the exact variant on screen: ArticleNo for article-based items,
  // metal / colour / diamond / size for design-based items.
  const activeCartIdentityKey = (() => {
    const { autocode, articleNo } = getActiveCartIdentity();
    if (!isDesignBaseWeb) return `${autocode}|${articleNo}`;
    return [
      autocode,
      "designbase",
      normCartText(metalType),
      normCartText(metalColor),
      designDiamond?.quality.value ?? normCartText(selectDiaQc),
      designDiamond?.origin.value ?? "",
      normCartText(selectCsQC),
      normCartText(sizeData),
    ].join("|");
  })();
  variantKeyRef.current = activeCartIdentityKey;
  const isPendingFor = (ref) =>
    Boolean(ref.current.timer) && ref.current.variantKey === activeCartIdentityKey;

  // Seeds qty / remark from the matching GetCount row whenever the row or the
  // selected variant changes. Variants without a cart row start clean.
  useEffect(() => {
    if (activeCartRow) {
      hadCartRowRef.current = true;
      const qty = Math.max(1, Number(activeCartRow.Quantity) || 1);
      const remark = activeCartRow.Remarks ?? "";
      syncedQtyRef.current = qty;
      syncedRemarkRef.current = remark;
      const recentlyEdited = (ref) =>
        ref.current.editedKey === activeCartIdentityKey && Date.now() - (ref.current.editedAt || 0) < 4000;
      if (!isPendingFor(qtySaveRef) && !recentlyEdited(qtySaveRef)) setCartQty(qty);
      if (!isPendingFor(remarkSaveRef) && !recentlyEdited(remarkSaveRef)) {
        cartRemarkRef.current = remark;
        setCartRemark(remark);
      }
    } else if (
      (remarkSaveRef.current.editedKey === activeCartIdentityKey && Date.now() - (remarkSaveRef.current.editedAt || 0) < 4000) ||
      (qtySaveRef.current.editedKey === activeCartIdentityKey && Date.now() - (qtySaveRef.current.editedAt || 0) < 4000)
    ) {
      // user is mid-edit on this same variant; keep what they typed
    } else {
      hadCartRowRef.current = false;
      syncedQtyRef.current = 1;
      syncedRemarkRef.current = "";
      console.log("[cartExtras] reset: no matching cart row", activeCartIdentityKey);
      setCartQty(1);
      cartRemarkRef.current = "";
      setCartRemark("");
    }
  }, [activeCartRowSig, activeCartIdentityKey]);

  // Flush pending debounced saves immediately when focus leaves the field,
  // the tab is hidden, or the page is closed.
  useEffect(() => {
    const flush = () =>
      [qtySaveRef, remarkSaveRef].forEach((ref) => {
        const p = ref.current;
        if (p.timer) {
          clearTimeout(p.timer);
          p.timer = null;
          p.run?.();
        }
      });
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("focusout", flush);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("focusout", flush);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  // Flush any pending debounced save if the page unmounts.
  useEffect(
    () => () => {
      [qtySaveRef, remarkSaveRef].forEach((ref) => {
        const p = ref.current;
        if (p.timer) {
          clearTimeout(p.timer);
          p.timer = null;
          p.run?.();
        }
      });
    },
    [],
  );

  const resolveActiveCartTarget = async () => {
    // GetCount rd1 now carries `cartid`, so no GetCart_Details call is needed.
    const row = matchActiveCartRow(
      (cartAndWishListRd1 || []).filter((r) => Number(r?.IsWishList) === 0),
    );
    const rowCartId = Number(row?.cartid ?? row?.CartId ?? row?.cartId) || 0;
    if (rowCartId > 0) return { id: rowCartId, autocode: row.autocode };
    const { articleId, art } = getActiveCartIdentity();
    const mappedCartId = Number(rd1CartMap?.[articleId]?.CartId) || 0;
    return mappedCartId > 0 && !isDesignBaseWeb
      ? { id: mappedCartId, autocode: art?.autocode }
      : null;
  };

  // Debounces a save for the variant currently on screen. The cart target is
  // resolved up front so a later variant switch can't redirect the save, and a
  // pending save for a previous variant is flushed immediately.
  const scheduleCartSave = (ref, delay, run) => {
    const p = ref.current;
    const key = variantKeyRef.current;
    if (p.timer && p.variantKey !== key) {
      clearTimeout(p.timer);
      p.timer = null;
      p.target = null;
      p.run?.();
    }
    if (p.timer) clearTimeout(p.timer);
    if (!p.target) p.target = resolveActiveCartTarget().catch(() => null);
    const target = p.target;
    p.variantKey = key;
    p.run = () => run(target, key);
    p.timer = setTimeout(() => {
      p.timer = null;
      p.target = null;
      p.run();
    }, delay);
  };

  // Not in cart: only local state (sent with ADDTOCART). In cart: debounced API.
  const handleCartQtyChange = (next, isInCart) => {
    const qty = clampProductQuantity(next);
    qtySaveRef.current.editedAt = Date.now();
    qtySaveRef.current.editedKey = variantKeyRef.current;
    setCartQty(qty);
    if (!isInCart) return;
    scheduleCartSave(qtySaveRef, 600, async (target, key) => {
      if (key === variantKeyRef.current && qty === syncedQtyRef.current) return;
      setIsCartExtrasSaving(true);
      try {
        const t = await target;
        if (!t?.id) throw new Error("Cart item not found");
        await updateQuantity(t.id, qty, cookie);
        if (key === variantKeyRef.current) syncedQtyRef.current = qty;
        storeFetchGetCountData?.();
      } catch (err) {
        console.log("updateQtyErr", err);
        if (key === variantKeyRef.current) setCartQty(syncedQtyRef.current);
        toast.error("Failed to update quantity");
      } finally {
        setIsCartExtrasSaving(false);
      }
    });
  };

  const handleCartRemarkChange = (text, isInCart) => {
    const value = String(text ?? "");
    remarkSaveRef.current.editedAt = Date.now();
    remarkSaveRef.current.editedKey = variantKeyRef.current;
    cartRemarkRef.current = value;
    if (!isInCart) return;
    scheduleCartSave(remarkSaveRef, 800, async (target, key) => {
      const trimmed = value.trim();
      console.log("[cartRemark] saving", { trimmed, key, current: variantKeyRef.current, synced: syncedRemarkRef.current });
      if (
        key === variantKeyRef.current &&
        trimmed === String(syncedRemarkRef.current ?? "").trim()
      ) {
        return;
      }
      setIsCartExtrasSaving(true);
      try {
        const t = await target;
        if (!t?.id) throw new Error("Cart item not found");
        await handleProductRemark({ id: t.id, autocode: t.autocode }, trimmed, cookie);
        if (key === variantKeyRef.current) syncedRemarkRef.current = trimmed;
        storeFetchGetCountData?.();
      } catch (err) {
        console.log("saveRemarkErr", err);
        toast.error("Failed to save remark");
      } finally {
        setIsCartExtrasSaving(false);
      }
    });
  };

  const handleCart = async (cartFlag) => {
    setIsCartBtnLoading(true);
    // Design-based products ignore the article variant; the selected dropdown values are sent instead.
    const cartCustomization = isDesignBaseWeb ? null : customizationDetail;
    const articleIdentity =
      customizationDetail ||
      rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
      rd1Data?.[0] ||
      {};
    const normalizeOption = (value) => String(value ?? "").trim().toLowerCase();
    const selectedMetalType = normalizeOption(metalType);
    const metal = selectedMetalType
      ? metalTypeCombo?.find(
          (ele) => normalizeOption(ele?.metaltype) === selectedMetalType,
        )
      : undefined;

    const [selectedDiaQuality = "", selectedDiaColor = ""] = String(
      selectDiaQc ?? "",
    ).split(",");
    const dia =
      diaQcCombo?.find(
        (ele) =>
          ele?.Quality == selectedDiaQuality &&
          ele?.color == selectedDiaColor,
      ) ?? (isDesignBaseWeb ? diaQcCombo?.[0] : diaQcCombo);

    const [selectedCsQuality = "", selectedCsColor = ""] = String(
      selectCsQC ?? "",
    ).split(",");
    const cs =
      csQcCombo?.find(
        (ele) =>
          ele?.Quality == selectedCsQuality &&
          ele?.color == selectedCsColor,
      ) ?? (isDesignBaseWeb ? csQcCombo?.[0] : csQcCombo);

    const selectedMetalColor = normalizeOption(metalColor);
    const mcArr =
      (selectedMetalColor
        ? metalColorCombo?.find(
            (ele) =>
              normalizeOption(ele?.colorcode) === selectedMetalColor ||
              normalizeOption(ele?.metalcolorname) === selectedMetalColor,
          )
        : undefined) ??
      metalColorCombo?.find(
        (ele) => Number(ele?.id) === Number(articleIdentity?.MetalColorId),
      );

    const prodObj = {
      IsDesignBaseWeb: isDesignBaseWeb ? 1 : 0,
      ...(designDiamond && { DiamondTypeId: Number(designDiamond.origin.value) }),
      ...getSolitairePayload(solitaireSelection, articleIdentity?.ArticleId),
      autocode:
        cartCustomization?.autocode ||
        (isDesignBaseWeb ? articleIdentity?.autocode : null) ||
        singleProd1?.autocode ||
        singleProd?.autocode,
      StockBarcode: cartCustomization?.StockBarcode || singleProd1?.StockBarcode || singleProd?.StockBarcode || "",
      Metalid:
        cartCustomization?.MetalTypeId ??
        metal?.Metalid ??
        metal?.metalid ??
        (isDesignBaseWeb ? articleIdentity?.MetalTypeId : null) ??
        (isDesignBaseWeb ? articleIdentity?.Metalid : null) ??
        singleProd?.MetalPurityid,
      MetalColorId:
        cartCustomization?.MetalColorId ??
        mcArr?.id ??
        (isDesignBaseWeb ? articleIdentity?.MetalColorId : null) ??
        singleProd?.MetalColorid,
      DiaQCid:
        cartCustomization?.DiaQCid ||
        designDiamond?.quality.value ||
        `${dia?.QualityId ?? 0},${dia?.ColorId ?? 0}`,
      CsQCid:
        cartCustomization?.CsQCid ||
        `${cs?.QualityId ?? 0},${cs?.ColorId ?? 0}`,
      Size: sizeData ?? cartCustomization?.Size ?? singleProd?.DefaultSize,
      Unitcost:
        cartCustomization?.TotalUnitCost ||
        singleProd1?.UnitCost ||
        singleProd?.UnitCost,
      markup:
        cartCustomization?.MarkUp ||
        singleProd1?.DesignMarkUp ||
        singleProd?.DesignMarkUp,
      UnitCostWithmarkup:
        cartCustomization?.UnitCostWithmarkup ||
        cartCustomization?.TotalUnitCost ||
        singleProd1?.UnitCostWithMarkUp ||
        singleProd?.UnitCostWithMarkUp,
      Remark: String(cartRemarkRef.current ?? cartRemark ?? "").trim(),
      Quantity: clampProductQuantity(cartQty),
      Metal_Cost:
        cartCustomization?.TotalMetalCost ||
        singleProd?.Metal_Cost ||
        singleProd1?.Metal_Cost,
      Labour_Cost:
        cartCustomization?.TotalMakingCost ||
        singleProd?.Labour_Cost ||
        singleProd1?.Labour_Cost,
      Diamond_Cost:
        cartCustomization?.TotalDiamondCost ||
        singleProd?.Diamond_Cost ||
        singleProd1?.Diamond_Cost,
      Diamond_SettingCost:
        cartCustomization?.TotalDiaSettingCost ||
        singleProd?.Diamond_SettingCost ||
        singleProd1?.Diamond_SettingCost,
      ColorStone_Cost:
        cartCustomization?.TotalColorStoneCost ||
        singleProd?.ColorStone_Cost ||
        singleProd1?.ColorStone_Cost,
      ColorStone_SettingCost:
        cartCustomization?.TotalCSSettingCost ||
        singleProd?.ColorStone_SettingCost ||
        singleProd1?.ColorStone_SettingCost,
      Misc_Cost:
        cartCustomization?.TotalMiscCost ||
        singleProd?.Misc_Cost ||
        singleProd1?.Misc_Cost,
      Misc_SettingCost:
        cartCustomization?.TotalSettingCost ||
        singleProd?.Misc_SettingCost ||
        singleProd1?.Misc_SettingCost,
      Other_Cost:
        cartCustomization?.TotalOtherCost ||
        singleProd?.Other_Cost ||
        singleProd1?.Other_Cost,
      SolPrice:
        cartCustomization?.SolPrice ||
        singleProd?.SolPric ||
        singleProd1?.SolPrice,
      ArticleNo:
        cartCustomization?.ArticleNo ||
        articleIdentity?.ArticleNo ||
        singleProd1?.ArticleNo ||
        singleProd?.ArticleNo ||
        decodeUrl?.ArticleNo ||
        "",
      ArticleId:
        cartCustomization?.ArticleId ||
        articleIdentity?.ArticleId ||
        defaultArticleId ||
        singleProd1?.ArticleId ||
        singleProd?.ArticleId ||
        0,
    };

    const activeArticleId =
      cartCustomization?.ArticleId ||
      articleIdentity?.ArticleId ||
      defaultArticleId ||
      singleProd1?.ArticleId ||
      singleProd?.ArticleId;

    if (cartFlag) {
      let res;
      try {
        res = await CartAndWishListAPI("Cart", prodObj, cookie);
      } catch (err) {
        console.log("addtocartErr", err);
      }
      if (res) {
        trackAlbumAction("cart", { ...prodObj, designno: singleProd?.designno }, { loginInfo: loginUserDetail });
        try {
          let cartC = res?.Data?.rd[0]?.Cartlistcount;
          let wishC = res?.Data?.rd[0]?.Wishlistcount;
          const newCartId = res?.Data?.rd[0]?.CartId;
          setWishCountNum(wishC);
          setCartCountNum(cartC);
          // Update per-article cart map
          if (activeArticleId) {
            setRd1CartMap((prev) => ({
              ...prev,
              [activeArticleId]: {
                ...prev[activeArticleId],
                IsInCart: 1,
                CartId: newCartId ?? prev[activeArticleId]?.CartId ?? 0,
              },
            }));
          }
          // Update global store map with the variant-exact key so listing &
          // detail stay in sync for this specific ArticleNo
          const addedKey = isDesignBaseWeb
            ? getDesignBaseCartWishKey(prodObj)
            : getCartWishKey(prodObj);
          if (addedKey) {
            setStoreCartArr?.((prev) => ({ ...prev, [addedKey]: true }));
          }
          syncedRemarkRef.current = String(
            cartRemarkRef.current ?? cartRemark ?? "",
          ).trim();
          syncedQtyRef.current = prodObj.Quantity;
          broadcast(
            "UPDATE_CART_COUNT",
            cartC,
            prodObj?.autocode,
            "cart",
            true,
            prodObj?.ArticleNo,
          );
          storeFetchGetCountData?.();
        } catch (error) {
          console.log("err", error);
        }
        setAddToCartFlag(cartFlag);
      }
    } else {
      const cartEntry = rd1CartMap[activeArticleId];
      const cartIdToRemove = cartEntry?.CartId;
      let res1;
      try {
        res1 = await RemoveCartAndWishAPI(
          "Cart",
          prodObj?.autocode,
          cookie,
          false,
          "",
          prodObj?.ArticleNo || "",
          cartIdToRemove,
        );
      } catch (err) {
        console.log("removecartErr", err);
      }
      if (res1) {
        trackAlbumAction("removeCart", { ...prodObj, designno: singleProd?.designno }, { loginInfo: loginUserDetail });
        try {
          let cartC = res1?.Data?.rd[0]?.Cartlistcount;
          let wishC = res1?.Data?.rd[0]?.Wishlistcount;
          setWishCountNum(wishC);
          setCartCountNum(cartC);
          // Clear per-article cart entry
          if (activeArticleId) {
            setRd1CartMap((prev) => ({
              ...prev,
              [activeArticleId]: {
                ...prev[activeArticleId],
                IsInCart: 0,
                CartId: 0,
              },
            }));
          }
          const removedKey = isDesignBaseWeb
            ? getDesignBaseCartWishKey(prodObj)
            : getCartWishKey(prodObj);
          if (removedKey) {
            setStoreCartArr?.((prev) => ({ ...prev, [removedKey]: false }));
          }
          broadcast(
            "UPDATE_CART_COUNT",
            cartC,
            prodObj?.autocode,
            "cart",
            false,
            prodObj?.ArticleNo,
          );
          storeFetchGetCountData?.();
        } catch (error) {
          console.log("err", error);
        }
        setAddToCartFlag(cartFlag);
      }
    }
    setIsCartBtnLoading(false);
  };

  const handleWishList = async (e, elv) => {
    const cartCustomization = isDesignBaseWeb ? null : customizationDetail;
    const articleIdentity =
      customizationDetail ||
      rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
      rd1Data?.[0] ||
      {};
    setWishListFlag(e?.target?.checked);
    setIsWishBtnLoading(true);

    let storeinitInside = storeinit;
    let logininfoInside = loginUserDetail;

    const normalizeOption = (value) => String(value ?? "").trim().toLowerCase();
    const selectedMetalType = normalizeOption(metalType);
    let metal = selectedMetalType
      ? metalTypeCombo?.find(
          (ele) => normalizeOption(ele?.metaltype) === selectedMetalType,
        )
      : undefined;

    const [selectedDiaQuality = "", selectedDiaColor = ""] = String(
      selectDiaQc ?? "",
    ).split(",");
    let dia = diaQcCombo?.filter(
      (ele) =>
        ele?.Quality == selectedDiaQuality &&
        ele?.color == selectedDiaColor,
    );
    if (isDesignBaseWeb && !dia?.length && diaQcCombo?.length) {
      dia = [diaQcCombo[0]];
    }

    const [selectedCsQuality = "", selectedCsColor = ""] = String(
      selectCsQC ?? "",
    ).split(",");
    let cs = csQcCombo?.filter(
      (ele) =>
        ele?.Quality == selectedCsQuality &&
        ele?.color == selectedCsColor,
    );
    if (isDesignBaseWeb && !cs?.length && csQcCombo?.length) {
      cs = [csQcCombo[0]];
    }

    const selectedMetalColor = normalizeOption(metalColor);
    let mcArr =
      (selectedMetalColor
        ? metalColorCombo?.find(
            (ele) =>
              normalizeOption(ele?.colorcode) === selectedMetalColor ||
              normalizeOption(ele?.metalcolorname) === selectedMetalColor,
          )
        : undefined) ??
      metalColorCombo?.find(
        (ele) => Number(ele?.id) === Number(articleIdentity?.MetalColorId),
      );

    let prodObj = {
      IsDesignBaseWeb: isDesignBaseWeb ? 1 : 0,
      ...(designDiamond && { DiamondTypeId: Number(designDiamond.origin.value) }),
      ...getSolitairePayload(solitaireSelection, articleIdentity?.ArticleId),
      autocode:
        cartCustomization?.autocode ||
        (isDesignBaseWeb ? articleIdentity?.autocode : null) ||
        singleProd1?.autocode ||
        singleProd?.autocode,
      StockBarcode: cartCustomization?.StockBarcode || singleProd1?.StockBarcode || singleProd?.StockBarcode || "",
      Metalid:
        cartCustomization?.MetalTypeId ??
        metal?.Metalid ??
        metal?.metalid ??
        (isDesignBaseWeb ? articleIdentity?.MetalTypeId : null) ??
        (isDesignBaseWeb ? articleIdentity?.Metalid : null) ??
        (logininfoInside?.MetalId ?? storeinitInside?.MetalId),
      MetalColorId:
        cartCustomization?.MetalColorId ??
        mcArr?.id ??
        (isDesignBaseWeb ? articleIdentity?.MetalColorId : null) ??
        singleProd?.MetalColorid,
      DiaQCid:
        cartCustomization?.DiaQCid ||
        designDiamond?.quality.value ||
        (dia?.length
          ? `${dia[0]?.QualityId},${dia[0]?.ColorId}`
          : (logininfoInside?.cmboDiaQCid ?? storeinitInside?.cmboDiaQCid)),
      CsQCid:
        cartCustomization?.CsQCid ||
        (cs?.length
          ? `${cs[0]?.QualityId},${cs[0]?.ColorId}`
          : (logininfoInside?.cmboCSQCid ?? storeinitInside?.cmboCSQCid)),
      Size:
        sizeData ??
        cartCustomization?.Size ??
        singleProd1?.DefaultSize ??
        singleProd?.DefaultSize,
      Unitcost:
        cartCustomization?.TotalUnitCost ||
        singleProd1?.UnitCost ||
        singleProd?.UnitCost,
      markup:
        cartCustomization?.MarkUp ||
        singleProd1?.DesignMarkUp ||
        singleProd?.DesignMarkUp,
      UnitCostWithmarkup:
        cartCustomization?.UnitCostWithmarkup ||
        cartCustomization?.TotalUnitCost ||
        singleProd1?.UnitCostWithMarkUp ||
        singleProd?.UnitCostWithMarkUp,
      Remark: "",
      Metal_Cost:
        cartCustomization?.TotalMetalCost ||
        singleProd?.Metal_Cost ||
        singleProd1?.Metal_Cost,
      Labour_Cost:
        cartCustomization?.TotalMakingCost ||
        singleProd?.Labour_Cost ||
        singleProd1?.Labour_Cost,
      Diamond_Cost:
        cartCustomization?.TotalDiamondCost ||
        singleProd?.Diamond_Cost ||
        singleProd1?.Diamond_Cost,
      Diamond_SettingCost:
        cartCustomization?.TotalDiaSettingCost ||
        singleProd?.Diamond_SettingCost ||
        singleProd1?.Diamond_SettingCost,
      ColorStone_Cost:
        cartCustomization?.TotalColorStoneCost ||
        singleProd?.ColorStone_Cost ||
        singleProd1?.ColorStone_Cost,
      ColorStone_SettingCost:
        cartCustomization?.TotalCSSettingCost ||
        singleProd?.ColorStone_SettingCost ||
        singleProd1?.ColorStone_SettingCost,
      Misc_Cost:
        cartCustomization?.TotalMiscCost ||
        singleProd?.Misc_Cost ||
        singleProd1?.Misc_Cost,
      Misc_SettingCost:
        cartCustomization?.TotalSettingCost ||
        singleProd?.Misc_SettingCost ||
        singleProd1?.Misc_SettingCost,
      Other_Cost:
        cartCustomization?.TotalOtherCost ||
        singleProd?.Other_Cost ||
        singleProd1?.Other_Cost,
      SolPrice:
        cartCustomization?.SolPrice ||
        singleProd?.SolPric ||
        singleProd1?.SolPrice,
      ArticleNo:
        cartCustomization?.ArticleNo ||
        articleIdentity?.ArticleNo ||
        singleProd1?.ArticleNo ||
        singleProd?.ArticleNo ||
        decodeUrl?.ArticleNo ||
        "",
      ArticleId:
        cartCustomization?.ArticleId ||
        articleIdentity?.ArticleId ||
        defaultArticleId ||
        singleProd1?.ArticleId ||
        singleProd?.ArticleId ||
        0,
    };

    const activeArticleId =
      cartCustomization?.ArticleId ||
      articleIdentity?.ArticleId ||
      defaultArticleId ||
      singleProd1?.ArticleId ||
      singleProd?.ArticleId;

    if (e.target.checked === true) {
      let res;
      try {
        res = await CartAndWishListAPI("Wish", prodObj, cookie);
      } catch (err) {
        console.log("addtowishErr", err);
      }
      if (res) {
        trackAlbumAction("like", { ...prodObj, designno: singleProd?.designno }, { loginInfo: loginUserDetail });
        try {
          let cartC = res?.Data?.rd[0]?.Cartlistcount;
          let wishC = res?.Data?.rd[0]?.Wishlistcount;
          setWishCountNum(wishC);
          setCartCountNum(cartC);
          // Update per-article wish map
          if (activeArticleId) {
            setRd1CartMap((prev) => ({
              ...prev,
              [activeArticleId]: {
                ...prev[activeArticleId],
                IsInWish: 1,
              },
            }));
          }
          const addedWishKey = isDesignBaseWeb
            ? getDesignBaseCartWishKey(prodObj)
            : getCartWishKey(prodObj);
          if (addedWishKey) {
            setStoreWishArr?.((prev) => ({ ...prev, [addedWishKey]: true }));
          }
          broadcast(
            "UPDATE_WISH_COUNT",
            wishC,
            prodObj?.autocode,
            "wish",
            true,
            prodObj?.ArticleNo,
          );
          storeFetchGetCountData?.();
        } catch (error) {
          console.log("err", error);
        }
      }
    } else {
      let res1;
      try {
        res1 = await RemoveCartAndWishAPI(
          "Wish",
          cartCustomization?.autocode || singleProd?.autocode,
          cookie,
          false,
          "",
          prodObj?.ArticleNo || "",
        );
      } catch (err) {
        console.log("removewishErr", err);
      }
      if (res1) {
        trackAlbumAction("dislike", { ...prodObj, designno: singleProd?.designno }, { loginInfo: loginUserDetail });
        try {
          let cartC = res1?.Data?.rd[0]?.Cartlistcount;
          let wishC = res1?.Data?.rd[0]?.Wishlistcount;
          setWishCountNum(wishC);
          setCartCountNum(cartC);
          // Clear per-article wish entry
          if (activeArticleId) {
            setRd1CartMap((prev) => ({
              ...prev,
              [activeArticleId]: {
                ...prev[activeArticleId],
                IsInWish: 0,
              },
            }));
          }
          const removedWishKey = isDesignBaseWeb
            ? getDesignBaseCartWishKey(prodObj)
            : getCartWishKey(prodObj);
          if (removedWishKey) {
            setStoreWishArr?.((prev) => ({ ...prev, [removedWishKey]: false }));
          }
          broadcast(
            "UPDATE_WISH_COUNT",
            wishC,
            prodObj?.autocode,
            "wish",
            false,
            prodObj?.ArticleNo,
          );
          storeFetchGetCountData?.();
        } catch (error) {
          console.log("err", error);
        }
      }
    }
    setIsWishBtnLoading(false);
  };

  useEffect(() => {
    let decodeobj = initialDecodeUrl;

    let mtTypeLocal = getSession("metalTypeCombo");

    let diaQcLocal = getSession("diamondQualityColorCombo");

    let csQcLocal = getSession("ColorStoneQualityColorCombo");

    setTimeout(() => {
      if (decodeUrl) {
        let metalArr;
        let diaArr;
        let csArr;

        let storeinitInside = storeinit;
        let logininfoInside = loginUserDetail;

        if (mtTypeLocal?.length) {
          metalArr = mtTypeLocal?.filter(
            (ele) =>
              ele?.Metalid ==
              (decodeobj?.m
                ? decodeobj?.m
                : (logininfoInside?.MetalId ?? storeinitInside?.MetalId)),
          )[0];
        }

        if (diaQcLocal?.length) {
          diaArr = diaQcLocal?.filter(
            (ele) =>
              ele?.QualityId ==
              (decodeobj?.d
                ? decodeobj?.d?.split(",")[0]
                : (
                  logininfoInside?.cmboDiaQCid ??
                  storeinitInside?.cmboDiaQCid
                ).split(",")[0]) &&
              ele?.ColorId ==
              (decodeobj?.d
                ? decodeobj?.d?.split(",")[1]
                : (
                  logininfoInside?.cmboDiaQCid ??
                  storeinitInside?.cmboDiaQCid
                ).split(",")[1]),
          )[0];
        }

        if (csQcLocal?.length) {
          csArr = csQcLocal?.filter(
            (ele) =>
              ele?.QualityId ==
              (decodeobj?.c
                ? decodeobj?.c?.split(",")[0]
                : (
                  logininfoInside?.cmboCSQCid ?? storeinitInside?.cmboCSQCid
                ).split(",")[0]) &&
              ele?.ColorId ==
              (decodeobj?.c
                ? decodeobj?.c?.split(",")[1]
                : (
                  logininfoInside?.cmboCSQCid ?? storeinitInside?.cmboCSQCid
                ).split(",")[1]),
          )[0];
        }

        const selectedArticle =
          rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
          customizationDetail ||
          rd1Data?.[0];
        const isDesignBaseArticle =
          isDesignBaseCartFlow || Number(selectedArticle?.IsDesignBaseWeb) === 1;
        const requestedCartMetal = Number(decodeobj?.fromCart) === 1
          ? mtTypeLocal.find(
              (metal) => String(metal?.metaltype ?? "").trim().toLowerCase() ===
                String(decodeobj?.metalTypeName ?? "").trim().toLowerCase(),
            ) || mtTypeLocal.find(
              (metal) => Number(metal?.Metalid) === Number(decodeobj?.m),
            )
          : null;
        setMetalType(
          requestedCartMetal?.metaltype || (selectedArticle?.MetalType
            ? selectedArticle.MetalType
            : metalArr?.metaltype),
        );

        // Design-base without an explicit cart/listing diamond: the article's
        // own diamond (rd2) is applied by the dedicated effect below, never the
        // store-wide default.
        if (Number(decodeobj?.fromCart) === 1) {
          setSelectDiaQc(`${diaArr?.Quality},${diaArr?.color}`);
          setSelectCsQC(`${csArr?.Quality},${csArr?.color}`);
        }
      }
    }, 500);
  }, [singleProd, rd1Data, defaultArticleId, customizationDetail, isDesignBaseCartFlow]);

  // Design-base default diamond = the default article's own diamond from the
  // SQLite response (rd2, StoneTypeid 1). Applied once per design/article so
  // later user changes are never overridden; a cart/listing `d` still wins.
  const articleDiaInitKeyRef = useRef(null);
  useEffect(() => {
    if (Number(initialDecodeUrl?.fromCart) === 1 || !rd1Data?.length || !rd2Data?.length) return;
    const selectedArticle =
      rd1Data.find((a) => a.ArticleId == defaultArticleId) ||
      customizationDetail ||
      rd1Data[0];
    if (selectedArticle?.ArticleId == null) return;

    const initKey = `${selectedArticle?.autocode ?? ""}:${selectedArticle.ArticleId}`;
    if (articleDiaInitKeyRef.current === initKey) return;

    const toValue = (stoneTypeId, comboName) => {
      const stone = rd2Data.find(
        (r) =>
          String(r?.ArticleId) === String(selectedArticle.ArticleId) &&
          Number(r?.StoneTypeid) === stoneTypeId,
      );
      if (!stone) return null;
      const comboMatch = getSession(comboName)?.find(
        (ele) =>
          ele?.QualityId == stone.QualityId && ele?.ColorId == stone.ColorId,
      );
      const firstCombo = stoneTypeId === 1 && !comboMatch ? getSession(comboName)?.[0] : null;
      const pick = comboMatch ?? firstCombo;
      return `${pick?.Quality ?? stone.Quality},${pick?.color ?? stone.Color}`;
    };

    const diaValue = toValue(1, "diamondQualityColorCombo");
    const csValue = toValue(2, "ColorStoneQualityColorCombo");
    articleDiaInitKeyRef.current = initKey;
    if (diaValue) setSelectDiaQc(diaValue);
    if (csValue) setSelectCsQC(csValue);
  }, [rd1Data, rd2Data, defaultArticleId, customizationDetail, initialDecodeUrl]);

  useEffect(() => {
    try {
      if (selectedThumbImg == undefined) return;

      if (selectedThumbImg) {
        setImageSrc(selectedThumbImg?.link?.imageUrl);
      } else {
        // Set a default image if no thumbnail is selected
        setImageSrc(pdVideoArr?.length > 0 ? noImageFound : "p.png");
      }
    } catch (error) {
      console.log("Error in fetching image", error);
    }
  }, [selectedThumbImg, pdVideoArr]);

  const fallbackImg = `${storeInit?.CDNDesignImageFol}${singleProd?.designno}~1.${singleProd?.ImageExtension}`;

  const handleError = (e) => {
    e.target.onerror = null;
    e.target.src = noImageFound;
  };

  const handleVideoError = (e) => {
    e.target.onerror = null;
    e.target.poster = noImageFound;
  };

  useEffect(() => {
    let storeinitInside = storeinit;
    let logininfoInside = loginUserDetail;
    let getDecode = initialDecodeUrl;
    let decodeobj = { ...getDecode };
    let isCurrentRoute = true;

    if (!decodeobj?.g) {
      decodeobj.g = {
        g: [
          ["", ""],
          ["", "", ""],
        ],
      };
    }
    setDecodeUrl(decodeobj);

    let mtTypeLocal = getSession("metalTypeCombo");

    let diaQcLocal = getSession("diamondQualityColorCombo");

    let csQcLocal = getSession("ColorStoneQualityColorCombo");

    let metalArr;
    let diaArr;
    let csArr;

    if (mtTypeLocal?.length) {
      metalArr =
        mtTypeLocal?.filter((ele) => ele?.Metalid == decodeobj?.m)[0]
          ?.Metalid ?? decodeobj?.m;
    }

    if (diaQcLocal) {
      diaArr =
        diaQcLocal?.filter(
          (ele) =>
            ele?.QualityId == decodeobj?.d?.split(",")[0] &&
            ele?.ColorId == decodeobj?.d?.split(",")[1],
        )[0] ?? `${decodeobj?.d?.split(",")[0]},${decodeobj?.d?.split(",")[1]}`;
    }

    if (csQcLocal) {
      csArr =
        csQcLocal?.filter((ele) => {
          return (
            ele?.QualityId == decodeobj?.c?.split(",")[0] &&
            ele?.ColorId == decodeobj?.c?.split(",")[1]
          );
        })[0] ??
        `${decodeobj?.c?.split(",")[0]},${decodeobj?.c?.split(",")[1]}`;
    }

    if (!(decodeobj?.b || decodeobj?.title || decodeobj?.a || decodeobj?.img)) {
      setloadingdata(true);
    }
    const FetchProductData = async () => {
      let obj1 = {
        mt: logininfoInside?.MetalId ?? storeinitInside?.MetalId,
        diaQc: diaArr
          ? `${diaArr?.QualityId ?? 0},${diaArr?.ColorId ?? 0}`
          : (logininfoInside?.cmboDiaQCid ?? storeinitInside?.cmboDiaQCid),
        csQc: csArr
          ? `${csArr?.QualityId ?? 0},${csArr?.ColorId ?? 0}`
          : (logininfoInside?.cmboCSQCid ?? storeinitInside?.cmboCSQCid),
      };

      let obj = {
        mt: metalArr
          ? metalArr
          : (logininfoInside?.MetalId ?? storeinitInside?.MetalId),
        diaQc: diaArr
          ? `${diaArr?.QualityId ?? 0},${diaArr?.ColorId ?? 0}`
          : (logininfoInside?.cmboDiaQCid ?? storeinitInside?.cmboDiaQCid),
        csQc: csArr
          ? `${csArr?.QualityId ?? 0},${csArr?.ColorId ?? 0}`
          : (logininfoInside?.cmboCSQCid ?? storeinitInside?.cmboCSQCid),
      };

      if (decodeobj?.title) {
        const loginInfo = getSession("loginUserDetail");
        const initialProd = {
          TitleLine: decodeobj.title,
          Nwt: decodeobj.nwt ? parseFloat(decodeobj.nwt) : 0,
          UnitCostWithMarkUp: decodeobj.price ? parseFloat(decodeobj.price) : 0,
          ArticleNo: decodeobj.ArticleNo ?? "",
          designno: decodeobj.b ?? "",
          autocode: decodeobj.a ?? "",
          ImageExtension: "webp",
          ImageCount: 1,
          MetalColorid: decodeobj?.metalColorId ?? loginUserDetail?.MetalColorId ?? loginInfo?.MetalColorId,
          ImageVideoDetail: decodeobj.mediaDet ?? "0",
        };
        setSingleProd(initialProd);
        setSingleProd1(initialProd);
        if (decodeobj.img) {
          setImageSrc(decodeobj.img);
        }
        setisPriceLoading(false);
      } else {
        setisPriceLoading(true);
        setSingleProd1({});
        setSingleProd({});
      }

      try {
        const res = await SingleArticleProdListAPI(
          decodeobj,
          decodeobj?.Size ?? sizeData,
          obj,
          cookie,
        );
        if (!isCurrentRoute) return;
        if (res && res?.pdList) {
          const prod = res?.pdList[0];
          // MRP/size-priced designs return no computed unit cost until a size
          // is chosen — keep the listing price (carried in the URL) as the
          // fallback instead of dropping to zero.
          if (
            !(Number(prod?.UnitCostWithMarkUp) > 0) &&
            !(Number(prod?.UnitCostWithmarkup) > 0) &&
            !(Number(prod?.TotalUnitCost) > 0) &&
            decodeobj?.price
          ) {
            const urlPrice = parseFloat(decodeobj.price);
            if (Number.isFinite(urlPrice) && urlPrice > 0) {
              prod.UnitCostWithMarkUp = urlPrice;
            }
          }
          setSingleProd(prod);

          // After API loads, re-apply the URL-specified metal color so images stay correct
          // (API may return the design's default metal which could differ from the card clicked)
          if (decodeobj?.metalColorId) {
            const mtColorLocal = getSession("MetalColorCombo") || [];
            const matchedColorObj = mtColorLocal.find(
              (ele) => Number(ele.id) === Number(decodeobj.metalColorId)
            );
            if (matchedColorObj?.colorcode) {
              handleMetalWiseColorImg(matchedColorObj.colorcode);
            }
          }

          if (res?.pdList?.length > 0) {
            setisPriceLoading(false);
            setloadingdata(false);
            setIsDataFound(false);

            // Website analytics: once per detail page view, only after the product detail API succeeded.
            const analyticsKey = `${prod?.autocode ?? ""}:${prod?.designno ?? ""}`;
            if (analyticsSentKeyRef.current !== analyticsKey) {
              analyticsSentKeyRef.current = analyticsKey;
              SaveWebsiteAnalytics(cookie, prod?.autocode, prod?.designno);
            }
          } else {
            setisPriceLoading(false);
            setloadingdata(false);
            setIsDataFound(true);
            return;
          }

          setDiaList(res?.pdResp?.rd3);
          setCsList(res?.pdResp?.rd4);

          let mappedRd1 = [];
          const mappedRd2 = (res?.pdResp?.rd2 || []).map((r) => ({
            ...r,
            ArticleId: r.ArticleId || r.id,
          }));
          if (res?.pdResp?.rd1?.length) {
            mappedRd1 = res.pdResp.rd1.map(r => {
              const metalId = r.metaltypeid || r.MetalTypeId || r.Metalid;
              const metalColorId = r.metalcolorid || r.MetalColorId;
              const metalType = r.metal || r.metaltypename || r.MetalType || r.metalpurityname;
              const metalColor = r.metalcolorname || r.MetalColor;
              const netWeight = r.Nwt || r.NetWeight;
              return {
                ...r,
                ArticleId: r.ArticleId || r.id,
                MetalTypeId: metalId,
                Metalid: metalId,
                MetalColorId: metalColorId,
                MetalType: metalType,
                MetalColor: metalColor,
                NetWeight: netWeight,
              };
            });
            setRd1Data(mappedRd1);
            const initMap = {};
            mappedRd1.forEach((r) => {
              initMap[r.ArticleId] = {
                IsInCart: r.IsInCart ?? 0,
                IsInWish: r.IsInWish ?? 0,
                CartId: r.CartId ?? 0,
              };
            });
            setRd1CartMap(initMap);
          }
          if (mappedRd2.length) setRd2Data(mappedRd2);

          const initialArticleId = decodeobj?.ArticleId
            ? parseInt(decodeobj?.ArticleId, 10)
            : null;
          const normalizedRouteValue = (value) =>
            String(value ?? "").trim().toLowerCase();
          const routeMetalId = decodeobj?.m;
          const routeMetalColorId = decodeobj?.metalColorId;
          const routeSize = decodeobj?.Size;
          const [routeDiaQualityId, routeDiaColorId] = String(
            decodeobj?.d ?? "",
          ).split(",");
          const [routeCsQualityId, routeCsColorId] = String(
            decodeobj?.c ?? "",
          ).split(",");
          const matchesRouteStone = (article, stoneType, qualityId, colorId) => {
            if (qualityId == null || colorId == null || qualityId === "") {
              return true;
            }
            const stone = mappedRd2.find(
              (row) =>
                row.ArticleId == article.ArticleId &&
                Number(row.StoneTypeid) === stoneType,
            );
            const rowQualityId =
              stone?.QualityId ??
              (stoneType === 1
                ? article.diamondqualityid
                : article.colorstonequalityid);
            const rowColorId =
              stone?.ColorId ??
              (stoneType === 1
                ? article.diamondcolorid
                : article.colorstonecolorid);
            if (rowQualityId == null && rowColorId == null) {
              return Number(qualityId) === 0 && Number(colorId) === 0;
            }
            return (
              Number(rowQualityId ?? 0) === Number(qualityId) &&
              Number(rowColorId ?? 0) === Number(colorId)
            );
          };
          const isCartNavigation = Number(decodeobj?.fromCart) === 1;
          const cartArticleRows = isCartNavigation
            ? mappedRd1.filter((article) => {
                const articleIdentityMatches = decodeobj?.ArticleId != null
                  ? article?.ArticleId == decodeobj.ArticleId
                  : decodeobj?.ArticleNo
                    ? normalizedRouteValue(article?.ArticleNo) ===
                      normalizedRouteValue(decodeobj.ArticleNo)
                    : normalizedRouteValue(article?.autocode) ===
                      normalizedRouteValue(decodeobj?.a);
                const metalMatches =
                  routeMetalId == null ||
                  Number(article?.MetalTypeId ?? article?.Metalid) ===
                    Number(routeMetalId);
                const metalColorMatches =
                  routeMetalColorId == null ||
                  Number(article?.MetalColorId) === Number(routeMetalColorId);
                const articleSize = normalizedRouteValue(
                  article?.Size ?? article?.DesignSize,
                );
                const sizeMatches =
                  !routeSize || !articleSize ||
                  articleSize === normalizedRouteValue(routeSize);
                return (
                  articleIdentityMatches &&
                  metalMatches &&
                  metalColorMatches &&
                  sizeMatches
                );
              })
            : [];
          const cartVariantArticle =
            cartArticleRows.find(
              (article) =>
                matchesRouteStone(
                  article,
                  1,
                  routeDiaQualityId,
                  routeDiaColorId,
                ) &&
                matchesRouteStone(
                  article,
                  2,
                  routeCsQualityId,
                  routeCsColorId,
                ),
            ) || cartArticleRows[0];
          const initialArticle =
            cartVariantArticle ||
            (initialArticleId != null && !isCartNavigation &&
              mappedRd1.find(
                (r) =>
                  r.ArticleId === initialArticleId ||
                  r.ArticleId == decodeobj?.ArticleId,
              )) ||
            (decodeobj?.ArticleNo &&
              mappedRd1.find(
                (r) =>
                  r.ArticleNo === decodeobj.ArticleNo ||
                  r.ArticleNo?.toLowerCase() ===
                  String(decodeobj.ArticleNo).toLowerCase(),
              )) ||
            (decodeobj?.a &&
              mappedRd1.find(
                (r) => r.autocode === decodeobj.a || r.autocode == decodeobj.a,
              )) ||
            mappedRd1[0];
          if (initialArticle) {
            setDefaultArticleId(initialArticle.ArticleId);
            if (!isCartNavigation && initialArticle.MetalType) {
              setMetalType(initialArticle.MetalType);
            }
            const diaStone = mappedRd2.find(
              (r) =>
                String(r.ArticleId) === String(initialArticle.ArticleId) &&
                Number(r.StoneTypeid) === 1,
            );
            const csStone = mappedRd2.find(
              (r) =>
                String(r.ArticleId) === String(initialArticle.ArticleId) &&
                Number(r.StoneTypeid) === 2,
            );
            setCustomizationDetail({
              ...initialArticle,
              ArticleId: initialArticle.ArticleId,
              ArticleNo: initialArticle.ArticleNo,
              autocode: initialArticle.autocode || prod?.autocode || "",
              Metalid: initialArticle.MetalTypeId,
              MetalColorId: initialArticle.MetalColorId,
              MetalType: initialArticle.MetalType,
              MetalColor: initialArticle.MetalColor,
              DiaQCid: diaStone
                ? `${diaStone.QualityId},${diaStone.ColorId}`
                : "0,0",
              DiaQCLabel: diaStone
                ? `${diaStone.Quality}-${diaStone.Color}`
                : null,
              CsQCid: csStone
                ? `${csStone.QualityId},${csStone.ColorId}`
                : "0,0",
              Size: initialArticle.Size,
              NetWeight: initialArticle.NetWeight,
            });
          }

          // ---------- Progressive Non-Blocking Parallel Secondary API Calls ----------
          if (prod) {
            // 1. Size Data
            getSizeData(prod, cookie)
              .then((sizeRes) => {
                setSizeCombo(sizeRes?.Data);
                const passedSize =
                  decodeobj?.Size ||
                  decodeobj?.g?.[0]?.[1] ||
                  initialArticle?.Size;

                const matchedSize = sizeRes?.Data?.rd?.find(
                  (size) =>
                    String(size.sizename).toLowerCase() ===
                    String(passedSize).toLowerCase(),
                )?.sizename;

                let initialsize =
                  matchedSize ||
                  (prod && prod.DefaultSize !== ""
                    ? prod.DefaultSize
                    : sizeRes?.Data?.rd?.find(
                      (size) => size.IsDefaultSize === 1,
                    )?.sizename === undefined
                      ? sizeRes?.Data?.rd?.[0]?.sizename
                      : sizeRes?.Data?.rd?.find(
                        (size) => size.IsDefaultSize === 1,
                      )?.sizename);
                setSizeData(initialsize);
              })
              .catch((err) => console.log("SizeErr", err));

            // 2. Stock Items
            // if (storeinitInside?.IsStockWebsite === 1 && prod?.autocode) {
            //   StockItemApi(prod.autocode, "stockitem", cookie)
            //     .then((res) => setStockItemArr(res?.Data?.rd))
            //     .catch((err) => console.log("stockItemErr", err));
            // }

            // 3. Similar Products
            if (
              storeinitInside?.IsProductDetailSimilarDesign === 1 &&
              prod?.autocode
            ) {
              StockItemApi(prod.autocode, "similarbrand", obj, cookie)
                .then((res) => setSimilarBrandArr(res?.Data?.rd))
                .catch((err) => console.log("similarbrandErr", err));
            }

            // 4. Design Set List
            // if (
            //   storeinitInside?.IsProductDetailDesignSet === 1 &&
            //   prod?.designno
            // ) {
            //   DesignSetListAPI(obj1, prod.designno, cookie)
            //     .then((res) => setDesignSetList(res?.Data?.rd))
            //     .catch((err) => console.log("designsetErr", err));
            // }
          }
        }
      } catch (err) {
        if (!isCurrentRoute) return;
        console.log("err", err);
        setisPriceLoading(false);
        setloadingdata(false);
      } finally {
        if (isCurrentRoute) {
          setLoadedDetailRoute({ location, payload: rawProductPayload });
        }
      }
    };

    FetchProductData();

    window.scroll({
      top: 0,
      behavior: "smooth",
    });
    return () => {
      isCurrentRoute = false;
    };
  }, [location, rawProductPayload, unwrappedSearchParams]);

  const callAllApi = async () => {
    let mtTypeLocal = getSession("metalTypeCombo");
    let diaQcLocal = getSession("diamondQualityColorCombo");
    let csQcLocal = getSession("ColorStoneQualityColorCombo");
    let mtColorLocal = getSession("MetalColorCombo");

    const comboTasks = [];

    if (!mtTypeLocal || mtTypeLocal?.length === 0) {
      comboTasks.push(
        MetalTypeComboAPI(cookie)
          .then((res) => {
            if (res?.Data?.rd) {
              sessionStorage.setItem(
                "metalTypeCombo",
                JSON.stringify(res.Data.rd),
              );
              setMetalTypeCombo(res.Data.rd);
            }
          })
          .catch((err) => console.log("metalTypeCombo err", err)),
      );
    } else {
      setMetalTypeCombo(mtTypeLocal);
    }

    if (!diaQcLocal || diaQcLocal?.length === 0) {
      comboTasks.push(
        DiamondQualityColorComboAPI()
          .then((res) => {
            if (res?.Data?.rd) {
              sessionStorage.setItem(
                "diamondQualityColorCombo",
                JSON.stringify(res.Data.rd),
              );
              setDiaQcCombo(res.Data.rd);
            }
          })
          .catch((err) => console.log("diaQcCombo err", err)),
      );
    } else {
      setDiaQcCombo(diaQcLocal);
    }

    if (!csQcLocal || csQcLocal?.length === 0) {
      comboTasks.push(
        ColorStoneQualityColorComboAPI()
          .then((res) => {
            if (res?.Data?.rd) {
              sessionStorage.setItem(
                "ColorStoneQualityColorCombo",
                JSON.stringify(res.Data.rd),
              );
              setCsQcCombo(res.Data.rd);
            }
          })
          .catch((err) => console.log("csQcCombo err", err)),
      );
    } else {
      setCsQcCombo(csQcLocal);
    }

    if (!mtColorLocal || mtColorLocal?.length === 0) {
      comboTasks.push(
        MetalColorCombo(cookie)
          .then((res) => {
            if (res?.Data?.rd) {
              sessionStorage.setItem(
                "MetalColorCombo",
                JSON.stringify(res.Data.rd),
              );
              setMetalColorCombo(res.Data.rd);
            }
          })
          .catch((err) => console.log("metalColorCombo err", err)),
      );
    } else {
      setMetalColorCombo(mtColorLocal);
    }

    if (comboTasks.length > 0) {
      await Promise.allSettled(comboTasks);
    }
  };

  useEffect(() => {
    if (storeinit) setStoreInit(storeinit);
    if (loginUserDetail) setLoginData(loginUserDetail);
  }, [storeinit, loginUserDetail]);

  useEffect(() => {
    const restoredWeight = Number(initialDecodeUrl?.nwt);
    const hasCartWeight =
      Number(initialDecodeUrl?.fromCart) === 1 &&
      initialDecodeUrl?.nwt != null &&
      initialDecodeUrl?.nwt !== "" &&
      Number.isFinite(restoredWeight);

    if (hasCartWeight) {
      const restoredMetalType =
        initialDecodeUrl?.metalTypeName ||
        metalTypeCombo.find(
          (metal) => Number(metal?.Metalid) === Number(initialDecodeUrl?.m),
        )?.metaltype;
      netWeightConversionBaseRef.current = {
        metalType: restoredMetalType,
        weight: restoredWeight,
      };
      setCalculatedNetWeight(restoredWeight);
      setHasUserChangedCartMetal(false);
      return;
    }

    netWeightConversionBaseRef.current = null;
    setCalculatedNetWeight(null);
    setHasUserChangedCartMetal(false);
  }, [
    rawProductPayload,
    location,
    initialDecodeUrl?.a,
    initialDecodeUrl?.b,
    initialDecodeUrl?.fromCart,
    initialDecodeUrl?.nwt,
    initialDecodeUrl?.metalTypeName,
    initialDecodeUrl?.m,
    metalTypeCombo,
  ]);

  useEffect(() => {
    const domain = storeInit?.domain || storeinit?.domain ||
      (typeof window !== "undefined" ? window.location.hostname : "");
    if (!domain) return;

    let cancelled = false;
    setMetalDensityLoaded(false);
    setMetalDensities([]);
    fetch(`/api/sqlite/metal-density?domain=${encodeURIComponent(domain)}`)
      .then((response) => response.ok ? response.json() : null)
      .then((result) => {
        if (!cancelled) {
          setMetalDensities(Array.isArray(result?.data) ? result.data : []);
          setMetalDensityLoaded(true);
        }
      })
      .catch((error) => {
        console.warn("Metal density cache unavailable:", error);
        if (!cancelled) setMetalDensityLoaded(true);
      });

    return () => { cancelled = true; };
  }, [storeInit?.domain, storeinit?.domain]);

  useEffect(() => {
    if (
      !metalDensityLoaded ||
      !hasUserChangedCartMetal ||
      !netWeightConversionBaseRef.current ||
      !metalType
    ) return;

    setCalculatedNetWeight(convertNetWeightByMetal({
      fromMetalType: netWeightConversionBaseRef.current.metalType,
      fromWeight: netWeightConversionBaseRef.current.weight,
      toMetalType: metalType,
      metalDensities,
    }));
  }, [
    metalDensityLoaded,
    metalDensities,
    hasUserChangedCartMetal,
    initialDecodeUrl?.fromCart,
    metalType,
  ]);

  useEffect(() => {
    callAllApi();
  }, [storeInit]);

  function checkImageAvailability(imageUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = imageUrl;
    });
  }

  const handleMetalWiseColorImgWithFlag = async (e) => {
    handleMetalWiseColorImg(e);
  };

  const ProdCardImageFunc = async () => {
    const mediaStoreInit = storeinit || storeInit;
    const pd = (singleProd1 && Object.keys(singleProd1).length > 0) ? singleProd1 : singleProd;
    const imageVideoDetail = pd?.ImageVideoDetail;

    let parsedData = [];
    if (imageVideoDetail && imageVideoDetail !== "0") {
      try {
        const data = typeof imageVideoDetail === "string" ? JSON.parse(imageVideoDetail) : imageVideoDetail;
        if (Array.isArray(data)) parsedData = data;
      } catch (err) {
        console.error("Invalid JSON in ImageVideoDetail:", err);
      }
    }

    const normalImages = parsedData.filter(item => Number(item?.TI) === 1);
    const colorImages = parsedData.filter(item => Number(item?.TI) === 2 && item?.CN);
    const normalVideos = parsedData.filter(item => Number(item?.TI) === 3);
    const colorVideos = parsedData.filter(item => Number(item?.TI) === 4 && item?.CN);

    const mtColorLocal = getSession("MetalColorCombo") || [];
    const targetColorObj = mtColorLocal.find(ele => Number(ele.id) === Number(pd?.MetalColorid));
    const targetCN = selectedMetalColor || pd?.MetalColor || targetColorObj?.colorcode;

    let matchedColorImgs = [];
    if (colorImages.length > 0 && targetCN) {
      const targetLower = targetCN.toLowerCase().trim();
      matchedColorImgs = colorImages.filter(item => {
        const cnLower = (item.CN || "").toLowerCase().trim();
        return cnLower === targetLower || cnLower.includes(targetLower) || targetLower.includes(cnLower);
      });
    }

    let pdImgList = [];
    if (matchedColorImgs.length > 0) {
      matchedColorImgs.forEach(item => {
        pdImgList.push({
          imageUrl: `${mediaStoreInit?.CDNDesignImageFol}${pd.designno}~${item.Nm}~${item.CN}.${item.Ex || "webp"}`,
          extension: item.Ex || "webp",
          cn: item.CN
        });
      });
    } else if (normalImages.length > 0) {
      normalImages.forEach(item => {
        pdImgList.push({
          imageUrl: `${mediaStoreInit?.CDNDesignImageFol}${pd.designno}~${item.Nm}.${item.Ex || "webp"}`,
          extension: item.Ex || "webp",
          cn: ""
        });
      });
    }

    let finalprodListimg = {};
    if (pdImgList.length > 0) {
      finalprodListimg = pdImgList[0];
      setSelectedThumbImg({
        link: {
          imageUrl: finalprodListimg?.imageUrl,
          extension: finalprodListimg?.extension,
        },
        type: "img",
      });

      const thumbImagePath = pdImgList.map(item => ({
        thumbImageUrl: item.cn
          ? `${mediaStoreInit?.CDNDesignImageFolThumb}${pd.designno}~${item.imageUrl.split("~")[1]}~${item.cn}.jpg`
          : `${mediaStoreInit?.CDNDesignImageFolThumb}${pd.designno}~${item.imageUrl.split("~")[1]?.split(".")[0]}.jpg`,
        originalImageExtension: item.extension
      }));
      setPdThumbImg(thumbImagePath);
      setThumbImgIndex(0);
    } else {
      setThumbImgIndex();
    }

    const buildVideoURL = (video, isColor = false) => {
      const base = mediaStoreInit?.CDNVPath;
      return isColor
        ? `${base}${pd.designno}~${video.Nm}~${video.CN}.${video.Ex}`
        : `${base}${pd.designno}~${video.Nm}.${video.Ex}`;
    };

    const pdvideoList = [
      ...colorVideos.map((v) => buildVideoURL(v, true)),
      ...normalVideos.map((v) => buildVideoURL(v)),
    ];
    setPdVideoArr(pdvideoList.length ? pdvideoList : []);

    setPdLoadImage(false);
    setMediaBuildDone(true);
    return finalprodListimg;
  };

  useEffect(() => {
    setPdLoadImage(true);
    ProdCardImageFunc();
  }, [singleProd, location, searchParams]);

  const handleMetalWiseColorImg = async (colorInput) => {
    let selectedColor = "";
    if (typeof colorInput === "string") {
      selectedColor = colorInput;
    } else if (colorInput?.target?.value) {
      selectedColor = colorInput.target.value;
    }

    const prod = (singleProd1 && Object.keys(singleProd1).length > 0) ? singleProd1 : singleProd;
    const { designno } = prod || {};
    const baseCDN = storeInit?.CDNDesignImageFol || storeinit?.CDNDesignImageFol;
    const thumbCDN = storeInit?.CDNDesignImageFolThumb || storeinit?.CDNDesignImageFolThumb;

    if (selectedColor) {
      setSelectedMetalColor(selectedColor);
      setMetalColor(selectedColor);
    }

    let parsedData = [];
    try {
      parsedData =
        prod?.ImageVideoDetail && prod.ImageVideoDetail !== "0"
          ? (typeof prod.ImageVideoDetail === "string" ? JSON.parse(prod.ImageVideoDetail) : prod.ImageVideoDetail)
          : [];
    } catch (err) {
      console.error("Invalid JSON in ImageVideoDetail:", err);
      return;
    }

    const colorImages = parsedData.filter(item => Number(item?.TI) === 2 && item?.CN);
    const normalImages = parsedData.filter(item => Number(item?.TI) === 1);

    let matchedColorImgs = [];
    if (selectedColor && colorImages.length > 0) {
      const targetLower = selectedColor.toLowerCase().trim();
      matchedColorImgs = colorImages.filter(item => {
        const cnLower = (item.CN || "").toLowerCase().trim();
        return cnLower === targetLower || cnLower.includes(targetLower) || targetLower.includes(cnLower);
      });
    }

    let pdImgList = [];
    if (matchedColorImgs.length > 0) {
      matchedColorImgs.forEach(item => {
        pdImgList.push({
          imageUrl: `${baseCDN}${designno}~${item.Nm}~${item.CN}.${item.Ex || "webp"}`,
          extension: item.Ex || "webp",
          cn: item.CN
        });
      });
    } else if (normalImages.length > 0) {
      normalImages.forEach(item => {
        pdImgList.push({
          imageUrl: `${baseCDN}${designno}~${item.Nm}.${item.Ex || "webp"}`,
          extension: item.Ex || "webp",
          cn: ""
        });
      });
    }

    if (pdImgList.length > 0) {
      const thumbImagePath = pdImgList.map(item => ({
        thumbImageUrl: item.cn
          ? `${thumbCDN}${designno}~${item.imageUrl.split("~")[1]}~${item.cn}.jpg`
          : `${thumbCDN}${designno}~${item.imageUrl.split("~")[1]?.split(".")[0]}.jpg`,
        originalImageExtension: item.extension
      }));

      setPdThumbImg(thumbImagePath);

      const safeIndex = (thumbImgIndex && thumbImgIndex < pdImgList.length) ? thumbImgIndex : 0;
      const mainImg = pdImgList[safeIndex];
      setSelectedThumbImg({
        link: {
          imageUrl: mainImg?.imageUrl,
          extension: mainImg?.extension,
        },
        type: "img",
      });
      setThumbImgIndex(safeIndex);
      setMetalWiseColorImg(mainImg?.imageUrl);
    }
  };

  useEffect(() => {
    let mtColorLocal = getSession("MetalColorCombo");
    const requestedColorId = Number(initialDecodeUrl?.fromCart) === 1
      ? initialDecodeUrl?.metalColorId ?? initialDecodeUrl?.i
      : null;
    const defaultArticleForColor =
      rd1Data?.find((article) => article.ArticleId == defaultArticleId) ||
      customizationDetail ||
      rd1Data?.[0];
    const selectedColorId =
      requestedColorId ??
      defaultArticleForColor?.MetalColorId ??
      singleProd?.MetalColorid ??
      singleProd1?.MetalColorid;
    const mcArr = (Number(initialDecodeUrl?.fromCart) === 1
      ? mtColorLocal?.find(
          (ele) => String(ele?.metalcolorname ?? "").trim().toLowerCase() ===
            String(initialDecodeUrl?.metalColorName ?? "").trim().toLowerCase(),
        )
      : null) || mtColorLocal?.find(
        (ele) => Number(ele?.id) === Number(selectedColorId),
      );

    setMetalColor(mcArr?.colorcode);
    if (requestedColorId != null && mcArr?.colorcode) {
      setSelectedMetalColor(mcArr.colorcode);
    }
  }, [singleProd, singleProd1, initialDecodeUrl, metalColorCombo, rd1Data, defaultArticleId]);

  const getDynamicVideo = (designno, count, extension) => {
    const getDesignVideoFol =
      (storeInit?.DesignImageFol).slice(0, -13) + "video/";
    const url = `${getDesignVideoFol}${designno}_${count > 0 ? count : 1}.${extension}`;
    return url;
  };

  const decodeEntities = (html) => {
    if (typeof document === "undefined" || !html) return html || "";
    var txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
  };

  // Design-based customization (IsDesignBaseWeb = 1): update the selected metal
  // and calculate its displayed net weight from the cached density snapshot.
  const handleDesignCustomChange = (e, type) => {
    const value = e?.target?.value;
    if (type === "mt") {
      setHasUserChangedCartMetal(true);
      const selectedMetal = metalTypeCombo.find(
        (metal) => String(metal?.metaltype ?? metal?.metaltypename).trim().toLowerCase() === String(value ?? "").trim().toLowerCase(),
      );
      const targetMetalType = selectedMetal?.metaltype || selectedMetal?.metaltypename || value;
      const currentArticle = customizationDetail || rd1Data?.find((article) => article.ArticleId === defaultArticleId) || rd1Data?.[0];
      const isCartRestore = Number(initialDecodeUrl?.fromCart) === 1;
      const cartWeight = Number(initialDecodeUrl?.nwt);
      const hasCartWeight = isCartRestore && initialDecodeUrl?.nwt != null &&
        initialDecodeUrl?.nwt !== "" && Number.isFinite(cartWeight);
      const fromMetalType = netWeightConversionBaseRef.current?.metalType ||
        (isCartRestore ? initialDecodeUrl?.metalTypeName : null) ||
        metalType || currentArticle?.MetalType || currentArticle?.metaltypename;
      const fromWeight = netWeightConversionBaseRef.current?.weight ??
        (hasCartWeight ? cartWeight : null) ??
        currentArticle?.NetWeight ?? currentArticle?.Nwt ??
        singleProd1?.NetWeight ?? singleProd?.NetWeight ?? singleProd?.Nwt;
      if (!netWeightConversionBaseRef.current && Number.isFinite(Number(fromWeight))) {
        netWeightConversionBaseRef.current = {
          metalType: fromMetalType,
          weight: Number(fromWeight),
        };
      }
      const conversionBase = netWeightConversionBaseRef.current || {
        metalType: fromMetalType,
        weight: fromWeight,
      };
      const convertedNetWeight = convertNetWeightByMetal({
        fromMetalType: conversionBase.metalType,
        fromWeight: conversionBase.weight,
        toMetalType: targetMetalType,
        metalDensities,
      });

      setMetalType(targetMetalType);
      if (Number.isFinite(Number(fromWeight))) {
        // Keep the cart's saved weight visible while density rows are loading.
        // Recalculate from the same original cart basis when the fetch completes.
        setCalculatedNetWeight(metalDensityLoaded ? convertedNetWeight : Number(fromWeight));
      }
    }
    if (type === "dt") setSelectDiaQc(value);
    if (type === "cs") setSelectCsQC(value);
    if (type === "size") setSizeData(value);
  };

  const handleCustomChange = async (e, type) => {
    let size = sizeData;

    let targetMetalType = metalType;
    let targetMetalColor = metalColor;
    let targetSize = sizeData;

    if (type === "mt") {
      targetMetalType = e.target.value;
      setMetalType(e.target.value);
    }
    if (type === "mc") {
      targetMetalColor = e.target.value;
      setMetalColor(e.target.value);
    }
    if (type === "size") {
      targetSize = e.target.value;
      setSizeData(e.target.value);
      size = e.target.value;
    }

    // Normalize targetSize: treat empty / dash as empty string
    const normalizedTargetSize =
      targetSize === "-" || targetSize === "" || !targetSize ? "" : targetSize;

    // Find the matching article in rd1Data based on target customizations
    let matchedArticle = rd1Data?.find((r) => {
      const matchMetal =
        r.MetalType?.toUpperCase() === targetMetalType?.toUpperCase();
      const matchColor =
        r.MetalColor?.toUpperCase() === targetMetalColor?.toUpperCase();
      const rSize = r.Size === "-" || r.Size === "" || !r.Size ? "" : r.Size;
      return matchMetal && matchColor && rSize === normalizedTargetSize;
    });

    // Fallback 1: match metal and color only, grab first available size
    if (!matchedArticle) {
      matchedArticle = rd1Data?.find((r) => {
        const matchMetal =
          r.MetalType?.toUpperCase() === targetMetalType?.toUpperCase();
        const matchColor =
          r.MetalColor?.toUpperCase() === targetMetalColor?.toUpperCase();
        return matchMetal && matchColor;
      });
    }

    // Fallback 2: fallback to default / first article
    if (!matchedArticle) {
      matchedArticle =
        rd1Data?.find((r) => r.ArticleId === defaultArticleId) || rd1Data?.[0];
    }

    // Resolve stones for the matched article from rd2Data
    let diaQcVal = "0,0";
    let diaQcLabel = null;
    let csQcVal = "0,0";

    if (matchedArticle && rd2Data?.length) {
      const diaStone = rd2Data.find(
        (r) =>
          String(r.ArticleId) === String(matchedArticle.ArticleId) &&
          Number(r.StoneTypeid) === 1,
      );
      if (diaStone) {
        diaQcVal = `${diaStone.QualityId ?? 0},${diaStone.ColorId ?? 0}`;
        diaQcLabel = `${diaStone.Quality}-${diaStone.Color}`;
      }

      const csStone = rd2Data.find(
        (r) =>
          String(r.ArticleId) === String(matchedArticle.ArticleId) &&
          Number(r.StoneTypeid) === 2,
      );
      if (csStone) {
        csQcVal = `${csStone.QualityId ?? 0},${csStone.ColorId ?? 0}`;
      }
    }

    // Update defaultArticleId state to matched article's ID
    if (matchedArticle?.ArticleId) {
      setDefaultArticleId(matchedArticle.ArticleId);
    }

    const targetAutocode =
      matchedArticle?.autocode ||
      rd1Data?.[0]?.autocode ||
      singleProd?.autocode ||
      singleProd1?.autocode ||
      decodeUrl?.a ||
      "";
    const targetDesignNo =
      matchedArticle?.designno ||
      rd1Data?.[0]?.designno ||
      singleProd?.designno ||
      singleProd1?.designno ||
      decodeUrl?.b ||
      "";
    const activeArticleNo =
      matchedArticle?.ArticleNo ||
      decodeUrl?.ArticleNo ||
      singleProd?.ArticleNo ||
      "";

    setCustomizationDetail({
      ...matchedArticle,
      ArticleId: matchedArticle?.ArticleId,
      ArticleNo: activeArticleNo,
      autocode: targetAutocode,
      Metalid: matchedArticle?.MetalTypeId,
      MetalColorId: matchedArticle?.MetalColorId,
      MetalType: matchedArticle?.MetalType,
      MetalColor: matchedArticle?.MetalColor,
      DiaQCid: diaQcVal,
      DiaQCLabel: diaQcLabel,
      CsQCid: csQcVal,
      Size: matchedArticle?.Size,
      NetWeight: matchedArticle?.NetWeight,
    });

    let prod = {
      a: targetAutocode,
      b: targetDesignNo,
      ArticleNo: activeArticleNo,
      ArticleId: matchedArticle?.ArticleId || defaultArticleId || "",
    };

    let obj = {
      mt:
        matchedArticle?.MetalTypeId ||
        (loginUserDetail?.MetalId ?? storeinit?.MetalId),
      diaQc: diaQcVal,
      csQc: csQcVal,
    };

    setisPriceLoading(true);
    const res = await SingleArticleProdListAPI(
      prod,
      size ?? sizeData,
      obj,
      cookie,
    );
    if (res) {
      setSingleProd1(res?.pdList[0]);
    }

    const chosenColor = matchedArticle?.MetalColor || matchedArticle?.metalcolorname || matchedArticle?.MetalColorName;
    if (chosenColor) {
      handleMetalWiseColorImg(chosenColor);
    }

    if (res?.pdList?.length > 0) {
      setisPriceLoading(false);
    }
    setnetWTData(res?.pdList[0]);
    setDiaList(res?.pdResp?.rd3);
    setCsList(res?.pdResp?.rd4);
    if (res?.pdResp?.rd1?.length) {
      const mappedRd1 = res.pdResp.rd1.map(r => {
        const metalId = r.metaltypeid || r.MetalTypeId || r.Metalid;
        const metalColorId = r.metalcolorid || r.MetalColorId;
        const metalType = r.metal || r.metaltypename || r.MetalType || r.metalpurityname;
        const metalColor = r.metalcolorname || r.MetalColor;
        const netWeight = r.Nwt || r.NetWeight;
        return {
          ...r,
          ArticleId: r.ArticleId || r.id,
          MetalTypeId: metalId,
          Metalid: metalId,
          MetalColorId: metalColorId,
          MetalType: metalType,
          MetalColor: metalColor,
          NetWeight: netWeight,
        };
      });
      setRd1Data(mappedRd1);
    }
    if (res?.pdResp?.rd2?.length) {
      const mappedRd2 = res.pdResp.rd2.map(r => ({
        ...r,
        ArticleId: r.ArticleId || r.id,
      }));
      setRd2Data(mappedRd2);
    }
  };

  const SizeSorting = (SizeArr) => {
    let SizeSorted = SizeArr?.sort((a, b) => {
      const nameA = parseInt(a?.sizename?.slice(0, -2), 10);
      const nameB = parseInt(b?.sizename?.slice(0, -2), 10);

      return nameA - nameB;
    });

    return SizeSorted;
  };

  // Keep state sync if searchParams/url changes
  useEffect(() => {
    const id = initialDecodeUrl?.ArticleId;
    if (id) {
      setDefaultArticleId(parseInt(id, 10));
    }
  }, [initialDecodeUrl]);

  // Handler called when user confirms selection in the customizer drawer
  const handleCustomizerConfirm = async (
    articleId,
    size,
    diaQcKey,
    metalCombo,
    selectedArticle,
    selectedSolitaire,
  ) => {
    const selectedArticleObj =
      selectedArticle ||
      rd1Data?.find((r) => String(r.ArticleId) === String(articleId));
    if (!selectedArticleObj) {
      console.warn("Customizer selection did not match an article; keeping the current article.", {
        articleId,
        metalType: metalCombo?.MetalType,
      });
      return;
    }

    const diaQcLocal = getSession("diamondQualityColorCombo") || [];
    const csQcLocal = getSession("ColorStoneQualityColorCombo") || [];

    // Resolve current dia/cs or keep existing selection
    const articleDiamonds = rd2Data.filter((stone) =>
      String(stone.ArticleId) === String(selectedArticleObj.ArticleId) && Number(stone.StoneTypeid) === 1);
    const articleDiamond = articleDiamonds.find((stone) =>
      `${stone.Quality}-${stone.Color ?? stone.color}`.toUpperCase() === diaQcKey?.toUpperCase()) ??
      articleDiamonds[0];
    const diaArr = articleDiamond ?? diaQcLocal.find(
      (ele) =>
        `${ele?.Quality}-${ele?.color}`.toUpperCase() === diaQcKey?.toUpperCase(),
    );

    const csArr = csQcLocal.find(
      (ele) =>
        ele?.Quality === selectCsQC?.split(",")[0] &&
        ele?.color === selectCsQC?.split(",")[1],
    );

    // Bind every displayed field to the exact article selected in the drawer.
    setDefaultArticleId(selectedArticleObj.ArticleId);
    setMetalType(selectedArticleObj.MetalType || metalCombo?.MetalType || metalType);
    setMetalColor(selectedArticleObj.MetalColor || metalCombo?.MetalColor || metalColor);
    setSizeData(selectedArticleObj.Size ?? size ?? sizeData);
    const targetArticleNo =
      selectedArticleObj?.ArticleNo || singleProd?.ArticleNo || "";
    const targetAutocode =
      selectedArticleObj?.autocode ||
      rd1Data?.[0]?.autocode ||
      singleProd?.autocode ||
      "";

    setCustomizationDetail({
      ...selectedArticleObj,
      ...getSolitairePayload(selectedSolitaire, selectedArticleObj.ArticleId),
      ArticleId: selectedArticleObj?.ArticleId,
      ArticleNo: targetArticleNo,
      autocode: targetAutocode,
      Metalid: selectedArticleObj?.MetalTypeId,
      MetalColorId: selectedArticleObj?.MetalColorId,
      MetalType: selectedArticleObj?.MetalType,
      MetalColor: selectedArticleObj?.MetalColor,
      DiaQCid: `${diaArr?.QualityId ?? 0},${diaArr?.ColorId ?? 0}`,
      DiaQCLabel: diaArr ? `${diaArr.Quality}-${diaArr.Color ?? diaArr.color}` : null,
      CsQCid: `${csArr?.QualityId ?? 0},${csArr?.ColorId ?? 0}`,
      Size: selectedArticleObj?.Size,
      NetWeight: selectedArticleObj?.NetWeight,
    });
    updateSolitaireSelection(selectedSolitaire);

    const chosenColor = selectedArticleObj?.MetalColor || metalCombo?.MetalColor || metalCombo?.MetalColorName || selectedArticleObj?.metalcolorname;
    if (chosenColor) {
      handleMetalWiseColorImg(chosenColor);
    }

    // No API call on customizer confirm — just update UI state with the selected combination
  };

  const compressAndEncode = (inputString) => {
    try {
      const uint8Array = new TextEncoder().encode(inputString);

      const compressed = Pako.deflate(uint8Array, { to: "string" });

      return btoa(String.fromCharCode.apply(null, compressed));
    } catch (error) {
      console.error("Error compressing and encoding:", error);
      return null;
    }
  };

  const handleMoveToDetail = (productData, imageUrl) => {
    let loginInfo = loginUserDetail;

    let obj = {
      a: productData?.autocode,
      b: productData?.designno,
      m: loginInfo?.MetalId,
      d: loginInfo?.cmboDiaQCid,
      c: loginInfo?.cmboCSQCid,
      f: {},
      g: decodeUrl?.g,
      img:
        imageUrl ??
        `${storeinit?.CDNDesignImageFol}${productData?.designno}~1.${productData?.ImageExtension}`,
      mediaDet: productData?.ImageVideoDetail ?? "",
      metalColorId: productData?.MetalColorid ?? null,
    };

    let encodeObj = compressAndEncode(JSON.stringify(obj));

    // Navigate(
    //   `/d/${productData?.TitleLine?.replace(/\s+/g, `_`)}${productData?.TitleLine?.length > 0 ? "_" : ""
    //   }${productData?.designno}?p=${encodeObj}`
    // );
    Navigate.push(
      `/d/${formatRedirectTitleLine(productData?.TitleLine)}${productData?.designno}?p=${encodeObj}`,
    );
    // step 1
    setSingleProd1({});
    setSingleProd({});
    setIsImageLoad(true);
    setWishListFlag(null);
  };

  const handleCartandWish = (e, ele, type) => {
    // console.log("event", e.target.checked, ele, type);
    let loginInfo = loginUserDetail;

    let prodObj = {
      StockId: ele?.StockId,
      // "autocode": ele?.autocode,
      // "Metalid": ele?.MetalPurityid,
      // "MetalColorId": ele?.MetalColorid,
      // "DiaQCid": loginInfo?.cmboDiaQCid,
      // "CsQCid": loginInfo?.cmboCSQCid,
      // "Size": ele?.Size,
      Unitcost: ele?.Amount,
      // "UnitCostWithmarkup": ele?.Amount,
      // "Remark": ""
    };

    if (e.target.checked == true) {
      CartAndWishListAPI(type, prodObj, cookie)
        .then((res) => {
          let cartC = res?.Data?.rd[0]?.Cartlistcount;
          let wishC = res?.Data?.rd[0]?.Wishlistcount;
          setWishCountNum(wishC);
          setCartCountNum(cartC);
          if (type === "Cart") {
            broadcast(
              "UPDATE_CART_COUNT",
              cartC,
              prodObj?.autocode,
              "cart",
              true,
            );
          } else {
            broadcast(
              "UPDATE_WISH_COUNT",
              wishC,
              prodObj?.autocode,
              "wish",
              true,
            );
          }
        })
        .catch((err) => console.log("err", err));
    } else {
      RemoveCartAndWishAPI(type, ele?.StockId, cookie, true)
        .then((res) => {
          let cartC = res?.Data?.rd[0]?.Cartlistcount;
          let wishC = res?.Data?.rd[0]?.Wishlistcount;
          setWishCountNum(wishC);
          setCartCountNum(cartC);
          if (type === "Cart") {
            broadcast(
              "UPDATE_CART_COUNT",
              cartC,
              prodObj?.autocode,
              "cart",
              false,
            );
          } else {
            broadcast(
              "UPDATE_WISH_COUNT",
              wishC,
              prodObj?.autocode,
              "wish",
              false,
            );
          }
        })
        .catch((err) => console.log("err", err));
    }

    if (type === "Cart") {
      setCartArr((prev) => ({
        ...prev,
        [ele?.StockId]: e.target.checked,
      }));
    }
  };

  const getCollectionId = singleProd?.Collectionid ?? singleProd1?.Collectionid;

  const getCollName = filterData
    ?.filter((item) => item?.Name === "Collection")
    ?.map((item) => {
      const options = JSON.parse(item?.options || "[]");
      const matchedOption = options.find(
        (option) => option.id === getCollectionId,
      );
      return matchedOption?.Name || null;
    })[0];

  const rawPassedImg = (decodeUrl?.img && !decodeUrl.img.includes("undefined") && !decodeUrl.img.startsWith("undefined"))
    ? decodeUrl.img
    : (initialDecodeUrl?.img && !initialDecodeUrl.img.includes("undefined") && !initialDecodeUrl.img.startsWith("undefined"))
      ? initialDecodeUrl.img
      : null;

  const mtColorLocalForFallback = getSession("MetalColorCombo") || [];
  const loginInfoForFallback = getSession("loginUserDetail");
  const urlMetalColorId = initialDecodeUrl?.metalColorId || decodeUrl?.metalColorId || initialDecodeUrl?.m || decodeUrl?.m;
  const fallbackColorId = singleProd?.MetalColorid || urlMetalColorId || loginUserDetail?.MetalColorId || loginInfoForFallback?.MetalColorId || mtColorLocalForFallback?.[0]?.id;
  const fallbackColorObj = mtColorLocalForFallback.find(ele => Number(ele.id) === Number(fallbackColorId));
  const activeColorCode = selectedMetalColor || fallbackColorObj?.colorcode;

  let validPassedImg = rawPassedImg;

  let resolvedImages = [];
  if (pdThumbImg?.length > 0) {
    resolvedImages = pdThumbImg.map((item) => {
      if (!item?.thumbImageUrl) return null;
      if (item.thumbImageUrl.includes("/Design_Thumb")) {
        const firstHalf = item.thumbImageUrl.split("/Design_Thumb")[0];
        const secondhalf = item.thumbImageUrl.split("/Design_Thumb")[1]?.split(".")[0];
        if (firstHalf && secondhalf) {
          return `${firstHalf}${secondhalf}.${item?.originalImageExtension || "webp"}`;
        }
      }
      return item.thumbImageUrl.replace(/\.[^/.]+$/, `.${item?.originalImageExtension || "webp"}`);
    }).filter(url => url && !url.includes("undefined") && !url.startsWith("undefined"));
  }

  if (resolvedImages.length === 0 && validPassedImg) {
    resolvedImages = [validPassedImg];
  }

  const dNo = singleProd?.designno || initialDecodeUrl?.b || decodeUrl?.b;
  const ext = singleProd?.ImageExtension || "webp";
  const baseFol = storeInit?.CDNDesignImageFol || storeinit?.CDNDesignImageFol;
  if (resolvedImages.length === 0 && dNo && baseFol) {
    const colorSuffix = activeColorCode ? `~${activeColorCode}` : "";
    resolvedImages = [`${baseFol}${dNo}~1${colorSuffix}.${ext}`];
  }

  const getImagesArr = resolvedImages;

  const derivedMediaBuildDone = mediaBuildDone || (validPassedImg ? true : false) || (resolvedImages.length > 0);
  const derivedIsMediaReady = isMediaReady || (validPassedImg ? true : false) || (resolvedImages.length > 0);

  useEffect(() => {
    if (!mediaBuildDone) return;
    const essentialDataReady =
      singleProd && Object.keys(singleProd).length > 0 && storeInit;

    if (!essentialDataReady) return;
    setIsMediaReady(true);
  }, [mediaBuildDone, singleProd, storeInit]);

  const HandleImageDialogOpen = (index) => {
    setSelectedImageIndex(index);
    setIsImageDialogOpen(true);
  };

  const HandleImageDialogClose = () => {
    setSelectedImageIndex(null);
    setIsImageDialogOpen(false);
  };

  useEffect(() => {
    if (lastSyncData && lastSyncData.autocode) {
      const { autocode, ArticleNo, type, status } = lastSyncData;
      // Keep the global store maps in sync at variant level when ArticleNo is known
      const preciseKey = ArticleNo ? getCartWishKey({ autocode, ArticleNo }) : null;
      if (type === "cart") {
        setAddToCartFlag(status);
        if (preciseKey) {
          setStoreCartArr?.((prev) => ({ ...prev, [preciseKey]: status }));
        }
      } else if (type === "wish") {
        setWishListFlag(status);
        if (preciseKey) {
          setStoreWishArr?.((prev) => ({ ...prev, [preciseKey]: status }));
        }
      }
    }
  }, [lastSyncData]);

  return {
    initialDecodeUrl,
    isInitialVariantLoading,
    hasPreHydratedData,
    initialMockProd,
    maxWidth1400,
    maxWidth1000,
    decodeUrl,
    storeInit,
    loginData,
    sizeData,
    setSizeData,
    singleProd,
    setSingleProd,
    singleProd1,
    setSingleProd1,
    diaList,
    csList,
    netWTData,
    calculatedNetWeight,
    hasUserChangedCartMetal,
    SizeCombo,
    metalTypeCombo,
    metalType,
    setMetalType,
    metalColor,
    setMetalColor,
    selectDiaQc: designDiamond ? `${designDiamond.quality.Quality},${designDiamond.quality.color}` : selectDiaQc,
    designDiamond,
    changeDesignDiamond,
    setSelectDiaQc,
    showtDiaQc,
    setShowDiaQc,
    diaQcCombo,
    csQcCombo,
    selectCsQC,
    setSelectCsQC,
    metalWiseColorImg,
    setMetalWiseColorImg,
    metalColorCombo,
    isPriceloading,
    selectedThumbImg,
    setSelectedThumbImg,
    pdThumbImg,
    setPdThumbImg,
    thumbImgIndex,
    setThumbImgIndex,
    pdVideoArr,
    setPdVideoArr,
    addToCardFlag,
    setAddToCartFlag,
    wishListFlag,
    setWishListFlag,
    isCartBtnLoading,
    isWishBtnLoading,
    isDataFound,
    pdLoadImage,
    recentlyViewedArr,
    imageSrc,
    setImageSrc,
    filterData,
    showPlaceholder,
    imageRefs,
    handleMouseMove,
    handleMouseLeave,
    selectedMetalColor,
    setSelectedMetalColor,
    isMediaReady,
    mediaBuildDone,
    rd1Data,
    rd2Data,
    customizationDetail,
    rd1CartMap,
    isImageDialogOpen,
    setIsImageDialogOpen,
    SelectedImageIndex,
    setSelectedImageIndex,
    loadingdata,
    SimilarBrandArr,
    designSetList,
    stockItemArr,
    cartArr,
    setCartArr,
    product,
    productSchema,
    filteredVideos,
    isExpanded,
    toggleText,
    isClamped,
    descriptionRef,
    descriptionText,
    fallbackImg,
    handleError,
    handleVideoError,
    callAllApi,
    checkImageAvailability,
    handleMetalWiseColorImgWithFlag,
    ProdCardImageFunc,
    handleMetalWiseColorImg,
    getDynamicVideo,
    getDynamicImages,
    decodeEntities,
    handleCustomChange,
    handleDesignCustomChange,
    SizeSorting,
    defaultArticleId,
    setDefaultArticleId,
    handleCustomizerConfirm,
    solitaireCustomization: {
      enabled: singleProd?.isSolitairealterinweb ?? initialDecodeUrl?.isSolitairealterinweb,
      selection: solitaireSelection,
      onChange: updateSolitaireSelection,
    },
    compressAndEncode,
    handleMoveToDetail,
    handleCartandWish,
    handleCart,
    cartQty,
    cartRemark,
    isCartExtrasSaving,
    handleCartQtyChange,
    handleCartRemarkChange,
    handleWishList,
    getCollectionId,
    getCollName,
    rawPassedImg,
    activeColorCode,
    validPassedImg,
    resolvedImages,
    getImagesArr,
    derivedMediaBuildDone,
    derivedIsMediaReady,
    HandleImageDialogOpen,
    HandleImageDialogClose,
    cookie,
    Navigate,
    location,
    loginUserDetail,
    storeCartArr,
    storeWishArr,
    imageNotFound,
    noImageFound,
  };
}

export default useProductDetail;
