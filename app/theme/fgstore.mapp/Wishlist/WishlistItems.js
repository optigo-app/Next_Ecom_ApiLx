"use client";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import React, { useEffect, useState } from "react";
import "./smr_wishlist.scss";
import Card from "@mui/material/Card";
import CardMedia from "@mui/material/CardMedia";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import CloseIcon from "@mui/icons-material/Close";
import { GetCountAPI } from "@/app/(core)/utils/API/GetCount/GetCountAPI";
import Cookies from "js-cookie";
import { toast } from "react-toastify";
import { formatter, formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { Skeleton } from "@mui/material";
import { useStore } from "@/app/(core)/contexts/StoreProvider";

const WishlistItems = ({ item, index, selectedValue, itemInCart, updateCount, countDataUpdted, itemsLength, currency, decodeEntities, WishCardImageFunc, handleRemoveItem, handleWishlistToCart, handleMoveToDetail, storeInit }) => {
  const [imageSrc, setImageSrc] = useState();
  const [isLoading, setisLoading] = useState(true);
  const { setCartCountNum, setWishCountNum } = useStore();
  const { format: formatCurrency, symbol: currencySymbol } = useCurrency();
  const visiterId = Cookies.get("visiterId");
  const CDNDesignImageFolThumb = storeInit?.CDNDesignImageFolThumb;
  const fullImagePath = `${CDNDesignImageFolThumb}${item?.designno}~1.jpg`;
  const noImageFound = "/Assets/image-not-found.jpg";

  // const isLoading = item?.loading;

  const loginInfo = JSON.parse(sessionStorage.getItem("loginUserDetail"));

  useEffect(() => {
    const delay = (index + 1) * 100;

    const timer = setTimeout(() => {
      setisLoading(false);
    }, delay);

    return () => clearTimeout(timer);
  }, [index]);

  useEffect(() => {
    let cancelled = false;
    const fallbackImage = `${CDNDesignImageFolThumb || ""}${item?.designno || ""}~1.jpg` || noImageFound;

    const loadWishlistImage = async () => {
      if (!item?.designno || Number(item?.ImageCount) <= 0) {
        if (!cancelled) setImageSrc(noImageFound);
        return;
      }

      try {
        const resolvedImage = await Promise.resolve(WishCardImageFunc?.(item));
        if (!cancelled) setImageSrc(resolvedImage || fallbackImage || noImageFound);
      } catch {
        if (!cancelled) setImageSrc(fallbackImage || noImageFound);
      }
    };

    loadWishlistImage();
    return () => { cancelled = true; };
  }, [item?.designno, item?.ImageCount, item?.metalcolorname, CDNDesignImageFolThumb]);

  const handleWishlistToCartFun = async (item) => {
    const returnValue = await handleWishlistToCart(item);
    if (returnValue?.msg == "success") {
      toast.success("Wishlist items added in cart", {
        toastId: `wishlist-to-cart-${item?.id}`,
        position: "bottom-center",
        style: {
          width: "max-content",
          margin: "0 auto",
          minHeight: "35px",
          padding: "4px 16px",
          fontSize: "13px",
          borderRadius: "20px",
          marginBottom: "60px",
        }
      });
      GetCountAPI(visiterId).then((res) => {
        setCartCountNum(res?.cartcount);
      });
    }
  };

  const handleRemoveItemFun = async (item) => {
    const returnValue = await handleRemoveItem(item);
    if (returnValue?.msg == "success") {
      GetCountAPI(visiterId).then((res) => {
        setWishCountNum(res?.wishcount);
      });
    }
  };

  return (
    <>
      {selectedValue == 1 ? (
        <Grid
          item
          size={{
            xs: itemsLength <= 2 ? 6 : 6,
            sm: itemsLength <= 2 ? 4 : 4,
            md: itemsLength <= 2 ? 4 : 4,
            lg: itemsLength <= 2 ? 2.4 : 2.4,
          }}
          className="smr_wlListGrid"
        >
          <Card className="smr_WlListCard">
            <div className="cardContent">
              {isLoading === true ? (
                <CardMedia style={{ width: "100%" }} className="smr_WlListImage">
                  <Skeleton
                    animation="wave"
                    variant="rectangular"
                    sx={{
                      width: {
                        xs: "100%",
                        sm: "260px", // ~599px
                        md: "270px", // ~880px
                        lg: "300px", // ~1050px
                        xl: "365px", // default
                      },
                      height: {
                        xs: "100%",
                        sm: "260px", // ~599px
                        md: "270px", // ~880px
                        lg: "300px", // ~1050px
                        xl: "365px", // default
                      },
                      aspectRatio: "1 / 1",
                      backgroundColor: "#e8e8e86e",
                    }}
                  />
                </CardMedia>
              ) : (
                <CardMedia
                  component="img"
                  image={imageSrc || item?.images || noImageFound}
                  alt=" "
                  loading="lazy"
                  className="smr_WlListImage"
                  draggable={true}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => handleMoveToDetail(item)}
                  sx={{
                    border: "none",
                    outline: "none",
                    boxShadow: "none",
                    "&:focus": { outline: "none" },
                    "&:active": { outline: "none" },
                  }}
                  onError={(e) => {
                    const imgEl = e.target;

                    // Prevent infinite loop
                    if (!imgEl.dataset.triedFullImage && fullImagePath) {
                      imgEl.src = fullImagePath;
                      imgEl.dataset.triedFullImage = "true";
                    } else if (!imgEl.dataset.triedNoImage) {
                      imgEl.src = noImageFound;
                      imgEl.dataset.triedNoImage = "true";
                    }
                  }}
                />
              )}
              <CardContent className="smr_cardContent" onClick={() => handleMoveToDetail(item)} style={{ cursor: 'pointer' }}>
                <div className="cardText">
                  <Typography variant="body2" className="smr_card-ContentData fg_smr_WlTitleline">
                    {(item?.ArticleNo || item?.designno) ? (item?.ArticleNo || item?.designno) : ""}
                    {(item?.ArticleNo || item?.designno) && formatTitleLine(item?.TitleLine) ? " - " : ""}
                    {formatTitleLine(item?.TitleLine) ? item?.TitleLine : ""}
                  </Typography>
                  <Typography variant="body2" className="smr_card-ContentData">
                    {storeInit?.IsGrossWeight == 1 && (
                      <>
                        <span className="smr_wishDT">GWT: </span>
                        {/* <span className='smr_wishDT'>{(item?.Gwt || 0).toFixed(3)?.replace(/\.?0+$/, '')}</span> */}
                        <span className="smr_wishDT">{(item?.Gwt || 0).toFixed(3)}</span>
                      </>
                    )}
                    {storeInit?.IsMetalWeight == 1 && (
                      <>
                        <span className="smr_pipes"> | </span>
                        <span className="smr_wishDT">NWT: </span>
                        <span className="smr_wishDT">{(item?.Nwt || 0).toFixed(3)}</span>
                      </>
                    )}
                    {storeInit?.IsDiamondWeight == 1 && (
                      <>
                        {(item?.Dwt != "0" || item?.Dpcs != "0") && (
                          <>
                            <span className="smr_pipes"> | </span>
                            <span className="smr_wishDT">DWT: </span>
                            <span>
                              {(item?.Dwt || 0).toFixed(3)} /{item?.Dpcs || 0}
                            </span>
                          </>
                        )}
                      </>
                    )}
                    {storeInit?.IsStoneWeight == 1 && (
                      <>
                        {(item?.CSwt != "0" || item?.CSpcs != "0") && (
                          <>
                            <span className="smr_pipes"> | </span>
                            <span className="smr_wishDT">CWT: </span>
                            <span>
                              {(item?.CSwt || 0).toFixed(3)} /{item?.CSpcs || 0}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </Typography>
                  <Typography variant="body2" className="smr_card-ContentData">
                    {storeInit?.IsMetalTypeWithColor == 1 && (
                      <>
                        {item?.metalcolorname !== "" && <span>{item.metalcolorname}</span>}
                        {item?.metalcolorname !== "" && item?.metaltypename !== "" && <span> - </span>}
                        {item?.metaltypename !== "" && <span>{item?.metaltypename}</span>}
                        {" / "}
                      </>
                    )}
                    {/* <span className="smr_currencyFont" dangerouslySetInnerHTML={{ __html: decodeEntities(currency) }} /> */}
                    {!isPriceHidden(storeInit) && (
                      <>
                        <span className="smr_currencyFont">{currencySymbol ?? loginInfo?.CurrencyCode ?? storeInit?.CurrencyCode}</span> <span>{formatCurrency(item?.FinalCost)}</span>
                      </>
                    )}
                  </Typography>
                </div>
                {/* <div className='designNoWlList'>
                            <p className='smr_DesignNoTExt'>{item?.designno}</p>
                        </div> */}
              </CardContent>
              <div className="smr_Wl-CartbtnDiv">
                <button className="smr_Wl-Cartbtn" onClick={() => handleWishlistToCartFun(item)}>
                  {item?.IsInCart != 1 ? "Add to cart +" : "In cart"}
                </button>
              </div>
            </div>
            <div className="closeWlIconDiv" onClick={(e) => handleRemoveItemFun(item)}>
              <CloseIcon className="closeWlIcon" />
            </div>
          </Card>
        </Grid>
      ) : (
        <Grid
          size={{
            xs: itemsLength <= 2 ? 6 : 6,
            sm: itemsLength <= 2 ? 4 : 3,
            md: itemsLength <= 2 ? 4 : 2,
            lg: itemsLength <= 2 ? 3 : 2
          }}
          className="smr_wlListGrid">
          <Card className="smr_WlListCard">
            <div className="cardContent">
              {isLoading === true ? (
                <CardMedia style={{ width: "100%" }} className="roop_WlListImage">
                  <Skeleton
                    animation="wave"
                    variant="rectangular"
                    sx={{
                      width: {
                        xs: "100%",
                        sm: "260px", // ~599px
                        md: "270px", // ~880px
                        lg: "300px", // ~1050px
                        xl: "365px", // default
                      },
                      height: {
                        xs: "100%",
                        sm: "260px", // ~599px
                        md: "270px", // ~880px
                        lg: "300px", // ~1050px
                        xl: "365px", // default
                      },
                      aspectRatio: "1 / 1",
                      backgroundColor: "#e8e8e86e",
                    }}
                  />
                </CardMedia>
              ) : (
                <CardMedia
                  component="img"
                  image={imageSrc || item?.images || noImageFound}
                  alt={item?.TitleLine}
                  className="smr_WlListImage2"
                  loading="lazy"
                  onClick={() => handleMoveToDetail(item)}
                  onError={(e) => {
                    if (item?.ImageCount > 0) {
                      e.target.src = fullImagePath ? fullImagePath : noImageFound;
                    } else {
                      e.target.src = noImageFound;
                    }
                  }}
                />
              )}
              <div className="smr_Wl-CartbtnDiv">
                <button className="smr_Wl-Cartbtn" onClick={() => handleWishlistToCartFun(item)}>
                  {item?.IsInCart != 1 ? "Add to cart +" : "In cart"}
                </button>
              </div>
            </div>
            <div className="closeWlIconDiv" onClick={(e) => handleRemoveItemFun(item)}>
              <CloseIcon className="closeWlIcon" />
            </div>
          </Card>
        </Grid>
      )}
    </>
  );
};

export default WishlistItems;
