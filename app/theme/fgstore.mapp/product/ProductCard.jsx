"use client";

import { Box, Button, Card, CardActionArea, CardContent, Checkbox, Skeleton, Typography } from "@mui/material";
import { Check, Heart, ShoppingBag } from "lucide-react";
import { findMetalColor, findMetalType, formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import { isItemInMap } from "@/app/(core)/utils/API/GetCount/GetCountAPI";
import { getProductPrice } from "../productPrice";
import { getListingStockLabel } from "../productState";
import SwiperProductCard from "./SwiperProductCard";
import styles from "../MobileCatalog.module.css";

export default function ProductCard({
  productData,
  handleCartandWish,
  cartArr,
  wishArr,
  handleMoveToDetail,
  selectedMetalId,
  imageUrl,
  RollImageUrl,
  storeInit,
  loginUserDetail,
  ImageView,
  related = false,
}) {
  const { format, symbol } = useCurrency();
  const currency = symbol ?? loginUserDetail?.CurrencyCode ?? storeInit?.CurrencyCode ?? "INR";
  const price = getProductPrice(productData);
  const showPrice = !isPriceHidden(storeInit) && price !== null;
  const inCart = isItemInMap(cartArr, productData, productData?.IsInCart === 1);
  const inWishlist = isItemInMap(wishArr, productData, productData?.IsInWish === 1);
  const isCartReady = Boolean(cartArr?.__hydrated);
  const isWishReady = Boolean(wishArr?.__hydrated);
  const article = productData?.ArticleNo || productData?.articleno || productData?.designno;
  const name = formatTitleLine(productData?.TitleLine || productData?.titleline)?.trim() || article || productData?.category;
  const metalId = productData?.MetalPurityid ?? productData?.Metalid ?? selectedMetalId;
  const metal = productData?.MetalTypePurity || findMetalType(metalId)?.[0]?.metaltype;
  const color = productData?.MetalColor || findMetalColor(productData?.MetalColorid)?.[0]?.metalcolorname;
  const material = [metal, color].filter(Boolean).join(" · ") || productData?.category;
  const status = getListingStockLabel(productData)
    || (Number(productData?.IsNewArrival) === 1 ? "New arrival"
    : Number(productData?.IsBestSeller) === 1 ? "Bestseller"
    : Number(productData?.IsTrending) === 1 ? "Trending" : null);
  const weights = [
    ["Net", productData?.Nwt, "g"],
    ["Gross", Number(storeInit?.IsGrossWeight) === 1 ? productData?.Gwt : null, "g"],
    ["Diamond", Number(storeInit?.IsDiamondWeight) === 1 ? productData?.Dwt : null, "ct"],
  ].filter(([, value]) => Number.isFinite(Number(value)) && Number(value) > 0);

  if (related) {
    return (
      <Card component="article" elevation={0} sx={{ minWidth: 0, height: "100%", display: "flex", flexDirection: "column", borderRadius: "14px", bgcolor: "#fff", border: "1px solid rgba(145,106,134,.08)", overflow: "hidden", scrollSnapAlign: "start" }}>
        <CardActionArea
          aria-label={`View ${name || "product"}`}
          onClick={() => handleMoveToDetail(productData, imageUrl)}
          sx={{ display: "block", position: "relative", aspectRatio: "1 / 1", overflow: "hidden", flexShrink: 0, "& > div": { position: "absolute", inset: 0 }, "& img": { display: "block", width: "100%", height: "100%", objectFit: "contain" } }}
        >
          <SwiperProductCard imageUrl={imageUrl} rollImageUrl={RollImageUrl} />
        </CardActionArea>
        <CardContent sx={{ minWidth: 0, height: 78, boxSizing: "border-box", p: "10px", "&:last-child": { pb: "10px" }, display: "flex", flexDirection: "column", gap: "5px" }}>
          {showPrice && <Typography noWrap sx={{ fontSize: "clamp(11px, 3.1vw, 14px)", fontWeight: 700, lineHeight: "18px", color: "#654359", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{currency} {format(price)}</Typography>}
          <Button
            title={name}
            onClick={() => handleMoveToDetail(productData, imageUrl)}
            sx={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, width: "100%", height: 32, minHeight: 32, p: 0, color: "#786c75", textAlign: "left", textTransform: "none", fontSize: 12, fontWeight: 500, lineHeight: "16px", alignContent: "start" }}
          >{name}</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card component="article" elevation={0} className={styles.card}>
      <CardActionArea
        aria-label={`View ${name || "product"}`}
        className={`${styles.cardMedia} ${ImageView ? styles.cardMediaWide : ""}`}
        onClick={() => handleMoveToDetail(productData, imageUrl)}
      >
        <SwiperProductCard imageUrl={imageUrl} rollImageUrl={RollImageUrl} />
      </CardActionArea>
      {status && !related && <span className={styles.cardStatus}>{status}</span>}
      <CardContent className={styles.cardBody}>
        <Box className={styles.cardHeading}>
          {showPrice
            ? <Typography className={styles.cardPrice}>{currency} {format(price)}</Typography>
            : <Button className={styles.cardTitle} onClick={() => handleMoveToDetail(productData, imageUrl)}>{name}</Button>}
          {!related && (!isWishReady ? <Skeleton variant="circular" width={18} height={18} sx={{ m: 1 }} /> : (
            <Checkbox
              slotProps={{ input: { "aria-label": "Wishlist" } }}
              icon={<Heart size={18} strokeWidth={1.55} />}
              checkedIcon={<Heart size={18} fill="currentColor" />}
              checked={inWishlist}
              onChange={(event) => handleCartandWish(event, productData, "Wish")}
              className={styles.cardWish}
            />
          ))}
        </Box>
        {showPrice && (
          <Button className={styles.cardTitle} onClick={() => handleMoveToDetail(productData, imageUrl)}>{name}</Button>
        )}
        {!related && article && article !== name && <Typography className={styles.cardCode}>{article}</Typography>}
        {!related && material && <Typography className={styles.cardMaterial}>{material}</Typography>}
        {!related && weights.length > 0 && (
          <Typography className={styles.cardWeight}>
            {weights.map(([label, value, unit]) => `${label} ${Number(value).toFixed(3)} ${unit}${label === "Diamond" && Number(storeInit?.IsDiamondPcs) === 1 && productData?.Dpcs != null ? ` / ${productData.Dpcs} pcs` : ""}`).join(" / ")}
          </Typography>
        )}
        {!related && <Box className={styles.cardActions}>
          {!related && (!isCartReady ? <Skeleton variant="rounded" height={40} /> : (
            <Button
              className={styles.cardCart}
              data-in-cart={inCart}
              aria-pressed={inCart}
              startIcon={inCart ? <Check size={15} /> : <ShoppingBag size={15} />}
              onClick={() => handleCartandWish({ target: { checked: !inCart } }, productData, "Cart")}
            >
              {inCart ? "In cart" : "Add to cart"}
            </Button>
          ))}
        </Box>}
      </CardContent>
    </Card>
  );
}
