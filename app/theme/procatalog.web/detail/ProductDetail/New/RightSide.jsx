import PriceBreakup from "@/app/(core)/components/product/PriceBreakup";
import { getPriceBreakup } from "@/app/(core)/utils/product/priceBreakup";
import DetailPrice from "@/app/(core)/components/product/DetailPrice";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import { useMemo, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Grid,
  Divider,
  Select,
  MenuItem,
  Skeleton,
  Checkbox,
  CircularProgress,
} from "@mui/material";

import { LableField, MenuItemSx, SelectSx } from "../New/CustomField";
import ProductCustomizationSection from "@/app/(core)/components/product/customization/ProductCustomizationSection";
import useCustomizationMode from "@/app/(core)/components/product/customization/useCustomizationMode";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import FavoriteIcon from "@mui/icons-material/Favorite";
import { motion } from "framer-motion";
import { getSession } from "@/app/(core)/utils/FetchSessionData";
import CustomizerDrawer from "../Customiziation";
import ProductDetailsSection from "./ProductDetailsSection";
import CartQtyRemark from "@/app/(core)/components/product/cartExtras/CartQtyRemark";
import { getDeliveryInfo } from "./deliveryUtils";
import {
  isDesignBaseItemInMap,
  isItemInMap,
} from "@/app/(core)/utils/API/GetCount/GetCountAPI";
import { useProductStock } from "@/app/(core)/hooks/useProductStock";
import {
  getStockBarcodeForProduct,
  normalizeBarcode,
  resolveProductStockStatus,
} from "@/app/(core)/utils/product/stockUtils";

const MotionButton = motion(Button);
const MotionCheckbox = motion(Checkbox);
import DesignNavChevrons from "./DesignNavChevrons";

const RightSide = ({
  TitleLine,
  DesignNo,
  collection,
  description,
  singleProd,
  singleProd1,
  calculatedNetWeight,
  hasUserChangedCartMetal = false,
  stockItemArr,
  metalType,
  metalColor,
  storeInit,
  diaQcCombo,
  diaList,
  selectDiaQc,
  designDiamond,
  changeDesignDiamond,
  SizeSorting,
  handleCustomChange,
  handleDesignCustomChange,
  SizeCombo,
  sizeData,
  metalTypeCombo,
  metalColorCombo,
  handleMetalWiseColorImg,
  handleMetalWiseColorImgWithFlag,
  selectCsQC,
  csList,
  csQcCombo,
  loginData,
  loadingdata,
  isPriceloading,
  pdLoadImage,
  handleCart,
  cartQty = 1,
  cartRemark = "",
  onCartRemarkChange,
  onCartQtyChange,
  isCartExtrasSaving = false,
  addToCardFlag,
  isCartBtnLoading = false,
  handleWishList,
  wishListFlag,
  isWishBtnLoading = false,
  // Customizer drawer props
  rd1 = [],
  rd2 = [],
  initialDecodeUrl,
  isInitialVariantLoading,
  defaultArticleId,
  customizationDetail,
  onCustomizerConfirm,
  solitaireCustomization,
  rd1CartMap = {},
  storeCartArr,
  storeWishArr,
  showColorStoneCustomization = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState("details");

  const toggleText = () => {
    setIsExpanded((prevState) => !prevState);
  };

  const defaultArticle =
    rd1?.find((r) => String(r.ArticleId) === String(defaultArticleId)) || rd1?.[0] || null;

  // IsDesignBaseWeb = 1 -> design-based customization, otherwise article-based (shared module).
  const {
    rawArticle,
    isDesignBase,
    isModeKnown: isCustomizationModeKnown,
    activeArticle,
  } = useCustomizationMode({
    rd1,
    customizationDetail,
    defaultArticleId,
    initialDecodeUrl,
    loadingdata,
    isPriceloading,
  });
  // Design-based products still have a default/selected article row with the
  // metadata used by the summary, even though customization mode has no active
  // article for the article-based drawer.
  const displayArticle = activeArticle || rawArticle || defaultArticle;
  const selectedMetalTypeOption = metalTypeCombo?.find(
    (option) =>
      String(option?.metaltype || "").trim().toLowerCase() ===
      String(metalType || "").trim().toLowerCase(),
  );
  const isCartRestore = Number(initialDecodeUrl?.fromCart) === 1;
  const metalPurityLabel = isDesignBase
    ? selectedMetalTypeOption?.metaltype || metalType || displayArticle?.MetalType || singleProd?.MetalTypePurity || "-"
    : activeArticle?.MetalType || selectedMetalTypeOption?.metaltype || displayArticle?.MetalType || metalType || singleProd?.MetalTypePurity || "-";
  const onDesignChange = handleDesignCustomChange || handleCustomChange;

  const isLoading = isPriceloading || pdLoadImage || loadingdata;
  const isPriceLoadingState = (isPriceloading || pdLoadImage || loadingdata) && !activeArticle && !singleProd?.UnitCostWithmarkup && !singleProd?.UnitCostWithMarkUp;
  const isNetWeightLoadingState = isLoading && !displayArticle?.NetWeight && !singleProd?.NetWeight && !singleProd?.Nwt;

  // Resolve diamond data against the displayed article (activeArticle is null in design-base mode).
  const defaultDiaStone =
    rd2?.find(
      (r) =>
        Number(r.ArticleId) === Number(displayArticle?.ArticleId) &&
        Number(r.StoneTypeid) === 1,
    ) || null;
  const defaultDiaQcLabel = defaultDiaStone
    ? [defaultDiaStone.Quality, defaultDiaStone.Color]
      .map((value) => String(value ?? "").trim().toUpperCase())
      .filter(Boolean)
      .join("-") || null
    : null;
  const defaultDiaOrigin = String(defaultDiaStone?.MaterialTypeName ?? "").trim();
  const diamondOrigin = designDiamond?.originLabel ?? defaultDiaOrigin;
  const selectedDiaLabel =
    selectDiaQc && !String(selectDiaQc).includes("undefined")
      ? String(selectDiaQc).replace(",", "-").toUpperCase()
      : null;
  const diamondQualityLabel = isDesignBase
    ? selectedDiaLabel || defaultDiaQcLabel
    : defaultDiaQcLabel;

  const decodeEntities = (html) => {
    var txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
  };

  // Design-based cart status must use the same article identity as the listing,
  // even though that mode has no active article in the customization drawer.
  const cartIdentityArticle = isDesignBase ? displayArticle : activeArticle;
  const activeArticleId = cartIdentityArticle?.ArticleId;
  const articleCartEntry = rd1CartMap[activeArticleId];

  const normalizedOption = (value) => String(value ?? "").trim().toLowerCase();
  const [selectedDiamondQuality, selectedDiamondColor] = String(
    selectDiaQc || "",
  ).split(",");
  const selectedDiamondOption = designDiamond?.quality ?? diaQcCombo?.find(
    (option) =>
      normalizedOption(option?.Quality) ===
      normalizedOption(selectedDiamondQuality) &&
      normalizedOption(option?.color) === normalizedOption(selectedDiamondColor),
  );
  const selectedMetalColorOption = metalColorCombo?.find(
    (option) =>
      normalizedOption(option?.colorcode) === normalizedOption(metalColor) ||
      normalizedOption(option?.metalcolorname) === normalizedOption(metalColor) ||
      Number(option?.id) === Number(displayArticle?.MetalColorId),
  );

  // Design-based cart identity follows every selected customization dimension;
  // article-based items continue to use their exact ArticleNo variant.
  const activeVariant = isDesignBase
    ? {
      IsDesignBaseWeb: 1,
      autocode: cartIdentityArticle?.autocode,
      metaltypeid: selectedMetalTypeOption?.Metalid ?? displayArticle?.MetalTypeId ?? displayArticle?.Metalid,
      metalcolorid: selectedMetalColorOption?.id ?? displayArticle?.MetalColorId,
      diamondqualityid: selectedDiamondOption?.QualityId ?? 0,
      diamondcolorid: selectedDiamondOption?.ColorId ?? 0,
      DesignSize: sizeData ?? displayArticle?.Size ?? "",
    }
    : {
      autocode: cartIdentityArticle?.autocode ?? singleProd?.autocode,
      ArticleNo: cartIdentityArticle?.ArticleNo ?? singleProd?.ArticleNo,
    };

  // When the global GetCount maps are hydrated they are the source of truth
  // (same maps the listing page uses), so the detail page always agrees with
  // the listing for this exact ArticleNo variant.
  const isAddedToCart = storeCartArr?.__hydrated
    ? (isDesignBase ? isDesignBaseItemInMap : isItemInMap)(storeCartArr, activeVariant)
    : articleCartEntry != null
      ? articleCartEntry.IsInCart === 1
      : addToCardFlag !== null
        ? addToCardFlag
        : singleProd?.IsInCart === 1;

  const isInWishlist = storeWishArr?.__hydrated
    ? (isDesignBase ? isDesignBaseItemInMap : isItemInMap)(storeWishArr, activeVariant)
    : articleCartEntry != null
      ? articleCartEntry.IsInWish === 1
      : wishListFlag !== null
        ? wishListFlag
        : singleProd?.IsInWish === 1;

  // Barrier: cart/wish buttons stay skeleton until the GetCount maps are
  // hydrated so the UI never flashes "Add to cart" -> "In cart".
  const isCartWishReady = Boolean(storeCartArr?.__hydrated);

  const stockLookupProducts = useMemo(
    () => [activeArticle, singleProd1, singleProd].filter(Boolean),
    [activeArticle, singleProd1, singleProd],
  );
  const { stockMap } = useProductStock(stockLookupProducts, {
    storeinit: storeInit,
    loginUserDetail: loginData,
    autoFetch: Boolean(singleProd || activeArticle),
  });
  const stockLookupArticle = activeArticle || singleProd1 || singleProd;
  const resolvedStockBarcode = getStockBarcodeForProduct(stockLookupArticle, stockMap);
  const resolvedStockRecord = resolvedStockBarcode
    ? stockMap.get(normalizeBarcode(resolvedStockBarcode))
    : null;
  const productStockInfo = resolvedStockRecord
    ? {
      ...getDeliveryInfo(singleProd, singleProd1, stockItemArr),
      isInMemo: resolvedStockRecord.InMemo === 1,
      isInStock: resolvedStockRecord.InMemo !== 1 && resolvedStockRecord.InStock === 1,
    }
    : getDeliveryInfo(singleProd, singleProd1, stockItemArr);
  const hasAnyInStockArticle = rd1.some((article) => {
    return resolveProductStockStatus(article, stockMap).isInStock;
  });
  const designReadyStockStatus = Number(
    singleProd?.IsInReadyStock ?? singleProd1?.IsInReadyStock,
  );
  const productReadyStockStatus =
    hasAnyInStockArticle || productStockInfo.isInStock || designReadyStockStatus === 1
      ? 1
      : productStockInfo.isInMemo || designReadyStockStatus === 2
        ? 2
        : 0;

  const breakup = getPriceBreakup({ activeArticle, singleProd, singleProd1, displayArticle });

  return (
    <>
      <Grid
        item
        size={{
          xs: 12,
          md: 5,
        }}
      >
        <Box
          sx={{
            position: "sticky",
            top: 150,
            height: "fit-content",
            width: "100%",
            px: {
              xs: 1, // mobile
              sm: 2, // small screens
              md: 4, // tablets
              lg: 5, // laptops
              xl: 6, // large desktops
            },
          }}
        >
          {/* <Typography
            variant="caption"
            sx={{
              color: "#757575",
              fontSize: "13px",
              letterSpacing: "0.5px",
              display: "block",
              mb: 0.5,
              fontWeight: 500,
            }}
          >
            Collection: {collection}
          </Typography> */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 0.5,
            }}
          >
            <Typography
              variant="body2"
              sx={{
                color: "#424242",
                fontSize: "16px",
                fontWeight: 600,
                letterSpacing: "1.5px",
              }}
            >
              {activeArticle?.ArticleNo || DesignNo}
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              {productReadyStockStatus === 1 || productReadyStockStatus === 2 ? (
                <Box
                  component="span"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    flexShrink: 0,
                    px: 1.25,
                    py: 0.5,
                    borderRadius: "4px",
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.3px",
                    color: productReadyStockStatus === 2 ? "#9A5A00" : "#216E3A",
                    backgroundColor: productReadyStockStatus === 2 ? "#FFF4DF" : "#E8F5EC",
                    border: `1px solid ${productReadyStockStatus === 2 ? "#F2D39A" : "#BFE3CA"}`,
                  }}
                >
                  {productReadyStockStatus === 2 ? "In Memo" : "In Stock"}
                </Box>
              ) : null}
              <DesignNavChevrons
                currentDesignNo={DesignNo}
                currentAutocode={activeArticle?.autocode || singleProd?.autocode}
                storeInit={storeInit}
              />
            </Box>
          </Box>

          {/* Title and Actions */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              mb: 1,
            }}
          >
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                fontSize: { xs: "22px", md: "26px" },
                color: "#1a1a1a",
                lineHeight: 1.3,
              }}
            >
              {TitleLine}
            </Typography>
          </Box>

          {/* Material Description */}
          <Typography
            variant="body2"
            sx={{
              color: "#616161",
              fontSize: "13px",
              mb: 2,
              lineHeight: 1.5,
            }}
          >
            {description?.length > 0 && (
              <>
                <div
                  className={`elv_prod_description ${isExpanded ? "show-more" : ""}`}
                >
                  <p className="description-text">{description}</p>
                  <Typography
                    className="toggle-text"
                    onClick={toggleText}
                    variant="body2"
                    sx={{
                      color: "#1976d2 !important",
                      fontSize: "13px",
                      cursor: "pointer",
                      fontWeight: 500,
                      "&:hover": {
                        textDecoration: "underline",
                      },
                    }}
                  >
                    {isExpanded ? "Show Less" : "Show More"}
                  </Typography>
                </div>
              </>
            )}
          </Typography>

          {!isPriceHidden(storeInit) && (
            <DetailPrice
              activeArticle={activeArticle}
              singleProd={singleProd}
              singleProd1={singleProd1}
              displayArticle={displayArticle}
              currencyCode={loginData?.CurrencyCode || storeInit?.CurrencyCode}
              loading={isPriceLoadingState}
              sx={{ mb: 3 }}
            />
          )}

          <Box sx={{ mb: 3, mt: 2 }}>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {/* Metal Purity */}
              <Grid
                item
                size={{
                  xs: 6,
                }}
              >
                <Typography sx={{ fontSize: "14px", color: "#666" }}>
                  Metal Purity
                </Typography>
                <Typography
                  sx={{
                    fontSize: "15px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                  }}
                >
                  {isInitialVariantLoading || (isLoading && !activeArticle && metalPurityLabel === "-") ? (
                    <Skeleton variant="text" width={60} aria-label="Loading metal purity" />
                  ) : (
                    metalPurityLabel
                  )}
                </Typography>
              </Grid>

              {/* Metal Color */}
              <Grid
                item
                size={{
                  xs: 6,
                }}
              >
                <Typography sx={{ fontSize: "14px", color: "#666" }}>
                  Metal Color
                </Typography>
                <Typography sx={{ fontSize: "15px", fontWeight: 600 }}>
                  {isLoading && !displayArticle?.MetalColor && !metalColor ? (
                    <Skeleton variant="text" width={60} />
                  ) : (
                    (metalColor && metalColor !== "-" ? metalColor : null) ||
                    displayArticle?.MetalColor ||
                    "-"
                  )}
                </Typography>
              </Grid>

              {/* Diamond QC — article based from rd2 */}
              {(isLoading || diamondQualityLabel) && (
                <Grid
                  item
                  size={{
                    xs: 6,
                  }}
                >
                  <Typography sx={{ fontSize: "14px", color: "#666" }}>
                    Diamond Quality
                  </Typography>

                  <Typography sx={{ fontSize: "15px", fontWeight: 600 }}>
                    {isLoading && !defaultDiaStone && !diamondQualityLabel ? (
                      <Skeleton variant="text" width={80} />
                    ) : (
                      diamondQualityLabel
                    )}
                  </Typography>
                </Grid>
              )}

              {/* Diamond Origin */}
              {(diamondOrigin || (isLoading && !designDiamond)) && (
                <Grid
                  item
                  size={{
                    xs: 6,
                  }}
                >
                  <Typography sx={{ fontSize: "14px", color: "#666" }}>
                    Diamond Origin
                  </Typography>
                  <Typography sx={{ fontSize: "15px", fontWeight: 600 }}>
                    {isLoading && !diamondOrigin ? (
                      <Skeleton variant="text" width={80} />
                    ) : (
                      diamondOrigin
                    )}
                  </Typography>
                </Grid>
              )}

              {/* Net Weight */}
              {storeInit?.IsMetalWeight === 1 && (
                <Grid
                  item
                  size={{
                    xs: 6,
                  }}
                >
                  <Typography sx={{ fontSize: "14px", color: "#666" }}>
                    Net Wt
                  </Typography>

                  <Typography sx={{ fontSize: "15px", fontWeight: 600 }}>
                    {isNetWeightLoadingState ? (
                      <Skeleton variant="text" width={50} />
                    ) : isCartRestore &&
                      !hasUserChangedCartMetal &&
                      initialDecodeUrl?.nwt != null &&
                      initialDecodeUrl?.nwt !== "" &&
                      Number.isFinite(Number(initialDecodeUrl.nwt)) ? (
                      Number(initialDecodeUrl.nwt).toFixed(3)
                    ) : calculatedNetWeight != null ? (
                      Number(calculatedNetWeight).toFixed(3)
                    ) : displayArticle?.NetWeight != null ? (
                      Number(displayArticle.NetWeight).toFixed(3)
                    ) : singleProd1?.NetWeight != null ||
                      singleProd?.NetWeight != null ||
                      singleProd?.Nwt != null ? (
                      (
                        singleProd1?.NetWeight ??
                        singleProd?.NetWeight ??
                        singleProd?.Nwt
                      )?.toFixed(3)
                    ) : (
                      "-"
                    )}
                  </Typography>
                </Grid>
              )}
            </Grid>
          </Box>
          {/* Size Selector */}
          {/* {SizeSorting?.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <Divider sx={{ mb: 2 }} />
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 1.5,
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    color: "#424242",
                    fontSize: "13px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                  }}
                >
                  Size
                </Typography>
              </Box>

              {singleProd?.IsMrpBase === 1 ? (
                <Box
                  sx={{
                    px: 1,
                    py: 0.8,
                    borderRadius: "10px",
                    bgcolor: "#f3f3f3",
                    fontSize: "14px",
                    fontWeight: 600,
                    display: "inline-block",
                    textTransform: "uppercase",
                  }}
                >
                  {singleProd?.DefaultSize || "-"}
                </Box>
              ) : (
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 1,
                  }}
                >
                  {SizeSorting?.map((ele) => (
                    <Box
                      key={ele?.id}
                      onClick={() =>
                        handleCustomChange(
                          { target: { value: ele?.sizename } },
                          "size",
                        )
                      }
                      sx={{
                        minWidth: 45,
                        px: 2,
                        py: 1,
                        borderRadius: 1.5,
                        textAlign: "center",
                        cursor: "pointer",
                        transition: "0.2s",
                        fontSize: "13px",
                        fontWeight: 600,

                        bgcolor: sizeData === ele?.sizename ? "#000" : "#fff",
                        color: sizeData === ele?.sizename ? "#fff" : "#000",
                        border:
                          sizeData === ele?.sizename
                            ? "2px solid #000"
                            : "1px solid #ccc",

                        "&:hover": {
                          border: "2px solid #000",
                        },
                      }}
                    >
                      {ele?.sizename || "-"}
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )} */}

          {/* Customization: design-based dropdowns OR article-based drawer (shared module) */}
          <ProductCustomizationSection
            storeInit={storeInit}
            isDesignBase={isDesignBase}
            isModeKnown={isCustomizationModeKnown}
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
              designDiamond,
              changeDesignDiamond,
              diaList,
              selectDiaQc,
              csQcCombo,
              csList,
              selectCsQC,
              SizeSorting,
              SizeCombo,
              sizeData,
              onChange: onDesignChange,
              handleMetalWiseColorImg,
              handleMetalWiseColorImgWithFlag,
              showColorStoneCustomization,
            }}
            ArticleDrawer={CustomizerDrawer}
            solitaireCustomization={solitaireCustomization}
            articleDrawerProps={{
              rd1,
              rd2,
              defaultArticleId,
              onConfirm: onCustomizerConfirm,
              loginData,
            }}
          />

          {/* Action Buttons & Product Info Section */}
          {loadingdata || isPriceloading || !isCartWishReady ? (
            <Box
              sx={{
                display: "flex",
                gap: 2,
                mt: 3,
                mb: 3,
              }}
            >
              <Skeleton
                variant="rectangular"
                width="50%"
                height={50}
                sx={{
                  borderRadius: "2px",
                }}
              />
              <Skeleton
                variant="rectangular"
                width="50%"
                height={50}
                sx={{
                  borderRadius: "2px",
                }}
              />
            </Box>
          ) : (
            <Box sx={{ mt: 3, mb: 3 }}>
              {/* Quantity & Remark (sent with add-to-cart, or saved via API when already in cart) */}
              {typeof onCartQtyChange === "function" && (
                <CartQtyRemark
                  isInCart={isAddedToCart}
                  quantity={cartQty}
                  onQuantityChange={onCartQtyChange}
                  remark={cartRemark}
                  onRemarkChange={onCartRemarkChange}
                  isSaving={isCartExtrasSaving}
                />
              )}
              {/* Action Buttons Row */}
              <Box sx={{ display: "flex", gap: 1.5, mb: 2 }}>
                {/* ADD / REMOVE TO CART */}
                <MotionButton
                  fullWidth
                  variant="outlined"
                  whileTap={{ scale: 0.98 }}
                  disabled={isCartBtnLoading}
                  onClick={() => handleCart(!isAddedToCart)}
                  sx={{
                    height: 48,
                    borderRadius: "2px",
                    fontSize: "14px",
                    fontWeight: 500,
                    letterSpacing: "0.5px",
                    textTransform: "none",
                    backgroundColor: isAddedToCart ? "#000000" : "#ffffff",
                    color: isAddedToCart ? "#ffffff" : "#000000",
                    border: "1px solid #000000",
                    boxShadow: "none",
                    transition: "all 0.2s ease",
                    "&:hover": {
                      backgroundColor: isAddedToCart ? "#222222" : "#f5f5f5",
                      borderColor: "#000000",
                    },
                  }}
                >
                  {isCartBtnLoading ? (
                    <CircularProgress size={20} sx={{ color: isAddedToCart ? "#ffffff" : "#000000" }} />
                  ) : isAddedToCart ? (
                    "Remove from cart"
                  ) : (
                    "Add to cart"
                  )}
                </MotionButton>

                {/* ADD / REMOVE WISHLIST */}
                <MotionButton
                  fullWidth
                  variant="contained"
                  whileTap={{ scale: 0.98 }}
                  disabled={isWishBtnLoading}
                  onClick={(e) => {
                    const fakeEvent = {
                      ...e,
                      target: {
                        ...(e?.target || {}),
                        checked: !isInWishlist,
                      },
                    };
                    handleWishList(fakeEvent, singleProd);
                  }}
                  startIcon={
                    isWishBtnLoading ? null : isInWishlist ? (
                      <FavoriteIcon
                        sx={{
                          fontSize: "20px !important",
                          color: "#e11d48 !important",
                        }}
                      />
                    ) : (
                      <FavoriteBorderIcon
                        sx={{
                          fontSize: "20px !important",
                          color: "#ffffff !important",
                        }}
                      />
                    )
                  }
                  sx={{
                    height: 48,
                    borderRadius: "2px",
                    fontSize: "14px",
                    fontWeight: 500,
                    letterSpacing: "0.5px",
                    textTransform: "none",
                    backgroundColor: "#000000",
                    color: "#ffffff",
                    border: "1px solid #000000",
                    boxShadow: "none",
                    transition: "all 0.2s ease",
                    "&:hover": {
                      backgroundColor: "#222222",
                      borderColor: "#222222",
                    },
                  }}
                >
                  {isWishBtnLoading ? (
                    <CircularProgress size={20} sx={{ color: "#ffffff" }} />
                  ) : isInWishlist ? (
                    "In Wishlist"
                  ) : (
                    "Add to wishlist"
                  )}
                </MotionButton>
              </Box>

              {/* Stock & Delivery Info Notice Box */}
              {(() => {
                const deliveryInfo = productStockInfo;
                return (
                  <Box
                    sx={{
                      backgroundColor: "#f5f5f5",
                      borderRadius: "2px",
                      p: 2,
                      mb: 3,
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        fontSize: "13px",
                        color: "#555555",
                        lineHeight: 1.65,
                      }}
                    >
                      {deliveryInfo.isInMemo ? (
                        <>This piece is currently available on memo. Please contact us for availability and delivery details.</>
                      ) : deliveryInfo.isInStock ? (
                        <>
                          This piece is in stock and will be delivered between{" "}
                          <strong style={{ color: "#111111", fontWeight: 700 }}>
                            {deliveryInfo.dateRangeStr}
                          </strong>
                          . Crafted in limited quantities to reduce waste and ensure
                          exceptional quality.
                        </>
                      ) : (
                        <>
                          This piece is made to order and will be delivered in 15 days (by{" "}
                          <strong style={{ color: "#111111", fontWeight: 700 }}>
                            {deliveryInfo.dateRangeStr}
                          </strong>
                          ). Crafted in limited quantities to reduce waste and ensure
                          exceptional quality.
                        </>
                      )}
                    </Typography>
                  </Box>
                );
              })()}

              {/* Trust Feature Badges List */}
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.6,
                  mb: 3.5,
                  pl: 0.5,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#222"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                  </svg>
                  <Typography
                    sx={{
                      fontSize: "13px",
                      color: "#222222",
                      fontWeight: 500,
                    }}
                  >
                    Anti Tarnish
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#222"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="21 8 21 21 3 21 3 8" />
                    <rect x="1" y="3" width="22" height="5" />
                    <line x1="10" y1="12" x2="14" y2="12" />
                  </svg>
                  <Typography
                    sx={{
                      fontSize: "13px",
                      color: "#222222",
                      fontWeight: 500,
                    }}
                  >
                    7 days Return / Exchange
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#222"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <Typography
                    sx={{
                      fontSize: "13px",
                      color: "#222222",
                      fontWeight: 500,
                    }}
                  >
                    12 month warranty
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#222"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <Typography
                    sx={{
                      fontSize: "13px",
                      color: "#222222",
                      fontWeight: 500,
                    }}
                  >
                    Hypoallergenic
                  </Typography>
                </Box>
              </Box>

              {/* Tabbed Product Details Container */}
              <Box
                sx={{
                  border: "1px solid #E5E5E5",
                  borderRadius: "2px",
                  overflow: "hidden",
                  mb: 3,
                }}
              >
                {/* Tab Header Bar */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    borderBottom: "1px solid #E5E5E5",
                    backgroundColor: "#F5F5F5",
                  }}
                >
                  <Button
                    disableRipple
                    onClick={() => setActiveTab("details")}
                    sx={{
                      py: 1.2,
                      px: 1,
                      borderRadius: 0,
                      fontSize: "12px",
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                      textTransform: "uppercase",
                      backgroundColor:
                        activeTab === "details" ? "#000000" : "transparent",
                      color: activeTab === "details" ? "#ffffff" : "#000000",
                      "&:hover": {
                        backgroundColor:
                          activeTab === "details" ? "#000000" : "#e0e0e0",
                      },
                    }}
                  >
                    PRODUCT DETAILS
                  </Button>
                  <Button
                    disableRipple
                    onClick={() => setActiveTab("care")}
                    sx={{
                      py: 1.2,
                      px: 1,
                      borderRadius: 0,
                      fontSize: "12px",
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                      textTransform: "uppercase",
                      borderLeft: "1px solid #E5E5E5",
                      borderRight: "1px solid #E5E5E5",
                      backgroundColor:
                        activeTab === "care" ? "#000000" : "transparent",
                      color: activeTab === "care" ? "#ffffff" : "#000000",
                      "&:hover": {
                        backgroundColor:
                          activeTab === "care" ? "#000000" : "#e0e0e0",
                      },
                    }}
                  >
                    PRODUCT CARE
                  </Button>
                  <Button
                    disableRipple
                    onClick={() => setActiveTab("pricebreakup")}
                    sx={{
                      py: 1.2,
                      px: 1,
                      borderRadius: 0,
                      fontSize: "12px",
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                      textTransform: "uppercase",
                      backgroundColor:
                        activeTab === "pricebreakup" || activeTab === "shipping"
                          ? "#000000"
                          : "transparent",
                      color:
                        activeTab === "pricebreakup" || activeTab === "shipping"
                          ? "#ffffff"
                          : "#000000",
                      "&:hover": {
                        backgroundColor:
                          activeTab === "pricebreakup" || activeTab === "shipping"
                            ? "#000000"
                            : "#e0e0e0",
                      },
                    }}
                  >
                    PRICE BREAKUP
                  </Button>
                </Box>

                {/* Tab Content Box */}
                <Box sx={{ p: 2.5, backgroundColor: "#ffffff" }}>
                  {activeTab === "details" && (
                    <Box>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.5,
                          mb: 1.5,
                          fontSize: "13px",
                          color: "#666666",
                        }}
                      >
                        <span>
                          SKU : {activeArticle?.ArticleNo || DesignNo || "-"}
                        </span>
                        <span style={{ color: "#CCCCCC" }}>|</span>
                        <Typography
                          component="span"
                          sx={{
                            fontWeight: 700,
                            textDecoration: "underline",
                            fontSize: "13px",
                            color: "#111111",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          {TitleLine || activeArticle?.ArticleNo || "ROPE CHIC"}
                        </Typography>
                      </Box>
                      <Typography
                        variant="body2"
                        sx={{
                          color: "#555555",
                          fontSize: "13px",
                          lineHeight: 1.6,
                        }}
                      >
                        {description ||
                          "This charming pendant necklace features a gold heart with a delicately suspended silver heart at its center. The playful twist detail and infinity charm on the chain symbolise eternal love and connection. A heartfelt piece perfect for gifting or personal keepsake."}
                      </Typography>
                    </Box>
                  )}

                  {activeTab === "care" && (
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: 3,
                        py: 2,
                        px: 1,
                      }}
                    >
                      {/* 1. Clean Using A Dry Soft Cloth */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                        }}
                      >
                        <Box
                          sx={{
                            mb: 1.5,
                            display: "flex",
                            justifyContent: "center",
                          }}
                        >
                          <svg
                            width="42"
                            height="42"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#111111"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M18 10l-4-4a2 2 0 0 0-2.83 0L4 13.17a2 2 0 0 0 0 2.83l2 2a2 2 0 0 0 2.83 0L16 11" />
                            <path d="M13 5l2-2" />
                            <path d="M19 11l2-2" />
                            <path d="M11 17l4 4" />
                            <path d="M14 3l1 1" />
                          </svg>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "12px",
                            color: "#555555",
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          Clean Using A Dry Soft Cloth
                        </Typography>
                      </Box>

                      {/* 2. Remove Before Entering Water */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                        }}
                      >
                        <Box
                          sx={{
                            mb: 1.5,
                            display: "flex",
                            justifyContent: "center",
                          }}
                        >
                          <svg
                            width="42"
                            height="42"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#111111"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 4v7a4 4 0 0 0 4 4h3v5" />
                            <path d="M11 11a3 3 0 0 1 6 0z" />
                            <line x1="12" y1="15" x2="11.5" y2="18" />
                            <line x1="14" y1="15" x2="14" y2="19" />
                            <line x1="16" y1="15" x2="16.5" y2="18" />
                          </svg>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "12px",
                            color: "#555555",
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          Remove Before Entering Water
                        </Typography>
                      </Box>

                      {/* 3. Store In An Airtight Plastic Pouches */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                        }}
                      >
                        <Box
                          sx={{
                            mb: 1.5,
                            display: "flex",
                            justifyContent: "center",
                          }}
                        >
                          <svg
                            width="42"
                            height="42"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#111111"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="3" y="6" width="18" height="13" rx="2" />
                            <path d="M3 10h18" />
                            <circle cx="12" cy="13" r="1.5" />
                          </svg>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "12px",
                            color: "#555555",
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          Store In An Airtight Plastic Pouches
                        </Typography>
                      </Box>

                      {/* 4. Avoid Contact With Perfumes & Chemicals */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                        }}
                      >
                        <Box
                          sx={{
                            mb: 1.5,
                            display: "flex",
                            justifyContent: "center",
                          }}
                        >
                          <svg
                            width="42"
                            height="42"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#111111"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="6" y="10" width="12" height="11" rx="2" />
                            <path d="M10 10V7h4v3" />
                            <path d="M12 7V4" />
                            <line x1="15" y1="3" x2="20" y2="1" />
                            <line x1="15" y1="5" x2="21" y2="5" />
                            <line x1="15" y1="7" x2="20" y2="9" />
                          </svg>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "12px",
                            color: "#555555",
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          Avoid Contact With Perfumes & Chemicals
                        </Typography>
                      </Box>

                      {/* 5. Remove When Sleeping */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                        }}
                      >
                        <Box
                          sx={{
                            mb: 1.5,
                            display: "flex",
                            justifyContent: "center",
                          }}
                        >
                          <svg
                            width="42"
                            height="42"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#111111"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M2 4v16" />
                            <path d="M2 12h20v8" />
                            <path d="M22 10v10" />
                            <circle cx="7" cy="9" r="2" />
                            <path d="M15 3h4l-4 4h4" />
                            <path d="M12 7h2.5l-2.5 2.5h2.5" />
                          </svg>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "12px",
                            color: "#555555",
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          Remove When Sleeping
                        </Typography>
                      </Box>

                      {/* 6. Wear Regularly */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                        }}
                      >
                        <Box
                          sx={{
                            mb: 1.5,
                            display: "flex",
                            justifyContent: "center",
                          }}
                        >
                          <svg
                            width="42"
                            height="42"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#111111"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M8 3a4 4 0 0 0 8 0" />
                            <path d="M6 3c0 6 3 11 6 11s6-5 6-11" />
                            <path d="M5 21h14" />
                            <path d="M9 18h6" />
                            <path d="M12 14v4" />
                            <circle cx="12" cy="8" r="1" />
                          </svg>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "12px",
                            color: "#555555",
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          Wear Regularly
                        </Typography>
                      </Box>
                    </Box>
                  )}

                  {(activeTab === "shipping" || activeTab === "pricebreakup") && (
                    <Box>
                      {!isPriceHidden(storeInit) &&
                        storeInit?.IsPriceBreakUp == 1 &&
                        (activeArticle
                          ? activeArticle?.IsMrpBase != 1
                          : (singleProd ?? singleProd1)?.IsMrpBase != 1) &&
                        (isLoading || breakup.rows.length > 0) && (
                          <PriceBreakup
                            breakup={breakup}
                            currencyCode={loginData?.CurrencyCode || storeInit?.CurrencyCode}
                            loading={isLoading}
                          />
                        )}
                    </Box>
                  )}
                </Box>
              </Box>

              <Box
                sx={{
                  mt: 4,
                }}
              >
                <ProductDetailsSection
                  diaList={diaList}
                  csList={csList}
                  rd1={rd1}
                  rd2={rd2}
                  defaultArticleId={defaultArticleId}
                  customizationDetail={customizationDetail}
                />
              </Box>
            </Box>
          )}
        </Box>
      </Grid>
    </>
  );
};

export default RightSide;
