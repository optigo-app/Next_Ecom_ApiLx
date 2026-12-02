"use client";

import { Skeleton, Typography } from "@mui/material";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useCurrency } from "@/app/(core)/hooks/useCurrency";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import { getProductPrice } from "../productPrice";
import MobileNavbar from "./_detComponents/NavigationBar";
import styles from "../MobileCatalog.module.css";
import { DetailFrame, DetailHero, DetailContent } from "./_detComponents/DetailScrollLayout";

export default function DetailPageSkeleton({ imageUrl, title, price, CurrencyCode, ArticleNo, media, showNavigation = true }) {
  const { storeInit } = useStore();
  const { format, symbol } = useCurrency();
  const name = title || ArticleNo;
  const image = media?.find((item) => item?.type === "image" && item?.src)?.src || imageUrl;
  const amount = getProductPrice({ UnitCostWithMarkUp: price });

  return (
    <>
      {showNavigation && <MobileNavbar />}
      <div className={styles.detail} aria-busy="true" aria-label="Loading product">
        <DetailFrame>
          <DetailHero>
            {image ? (
              <div className={styles.heroMedia}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt={name || "Product"} />
              </div>
            ) : <Skeleton className={styles.heroMedia} variant="rectangular" />}
          </DetailHero>
          <DetailContent>
            <div className={styles.summary}>
              {name
                ? <Typography className={styles.detailTitle}>{name}</Typography>
                : <Skeleton variant="rounded" width="60%" height={28} />}
              {!isPriceHidden(storeInit) && (
                amount !== null
                  ? <Typography className={styles.detailPrice}>{symbol ?? CurrencyCode} {format(amount)}</Typography>
                  : <Skeleton variant="rounded" width={112} height={25} />
              )}
            </div>
            <div className={styles.panelContent}>
              <Skeleton variant="rounded" height={100} />
            </div>
          </DetailContent>
        </DetailFrame>
        <div className={styles.purchaseDock} aria-hidden="true">
          <Skeleton variant="rounded" height={44} sx={{ flex: 1 }} />
        </div>
      </div>
    </>
  );
}
