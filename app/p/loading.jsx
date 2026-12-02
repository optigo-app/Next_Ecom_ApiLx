"use client";

import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { themeMap } from "@/app/(core)/utils/ThemeMap";
import ProductPageSkeleton from "@/app/theme/beluxjewel.web/product/ProductList/New/ProductPageSkeleton";
import MobileProductPageSkeleton from "@/app/theme/fgstore.mapp/product/ProductPageSkeleton";

export default function Loading() {
  const { storeInit } = useStore();
  const theme = themeMap[storeInit?.domain?.toLowerCase()];

  if (theme?.page !== "fgstore.mapp") return <ProductPageSkeleton />;

  return <MobileProductPageSkeleton />;
}
