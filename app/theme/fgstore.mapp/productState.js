import { getProductPrice } from "./productPrice";

const normalize = (value) => String(value ?? "").trim().toLowerCase();

export function resolveDetailSelection({
  isDesignBase, displayArticle, activeArticle, singleProd,
  metalType, metalColor, selectDiaQc, sizeData,
  metalTypeCombo = [], metalColorCombo = [], diaQcCombo = [],
}) {
  const metalOpt = metalTypeCombo.find((option) => normalize(option.metaltype) === normalize(metalType));
  const [quality, color] = String(selectDiaQc || "").split(",");
  const diaOpt = diaQcCombo.find((option) => normalize(option.Quality) === normalize(quality) && normalize(option.color) === normalize(color));
  const colorOpt = metalColorCombo.find((option) => metalColor && (
    normalize(option.colorcode) === normalize(metalColor) || normalize(option.metalcolorname) === normalize(metalColor)
  )) || metalColorCombo.find((option) => displayArticle?.MetalColorId != null && Number(option.id) === Number(displayArticle.MetalColorId));
  const article = isDesignBase ? displayArticle : activeArticle;
  const activeVariant = isDesignBase ? {
    IsDesignBaseWeb: 1,
    autocode: article?.autocode ?? singleProd?.autocode,
    metaltypeid: metalOpt?.Metalid ?? displayArticle?.MetalTypeId ?? displayArticle?.Metalid,
    metalcolorid: colorOpt?.id ?? displayArticle?.MetalColorId,
    diamondqualityid: diaOpt?.QualityId ?? 0,
    diamondcolorid: diaOpt?.ColorId ?? 0,
    DesignSize: sizeData ?? displayArticle?.Size ?? "",
  } : {
    autocode: article?.autocode ?? singleProd?.autocode,
    ArticleNo: article?.ArticleNo ?? singleProd?.ArticleNo,
  };
  return { metalOpt, diaOpt, colorOpt, activeVariant };
}

export function getDetailPrice({ activeArticle, singleProd, singleProd1, displayArticle }) {
  if (activeArticle) {
    // Article totals follow Procatalog's selected-article price precedence.
    return getProductPrice({ UnitCostWithMarkUp: activeArticle.UnitCostWithmarkup ?? activeArticle.TotalUnitCost ?? activeArticle.UnitCostWithMarkUp });
  }
  return getProductPrice(singleProd1) ?? getProductPrice(singleProd) ?? getProductPrice(displayArticle);
}

export function getDetailNetWeight({ isCartRestore, hasUserChangedCartMetal, initialDecodeUrl, calculatedNetWeight, displayArticle, singleProd1, singleProd }) {
  const restoredWeight = initialDecodeUrl?.nwt;
  if (isCartRestore && !hasUserChangedCartMetal && restoredWeight != null && restoredWeight !== "" && Number.isFinite(Number(restoredWeight))) return Number(restoredWeight);
  return calculatedNetWeight ?? displayArticle?.NetWeight ?? singleProd1?.NetWeight ?? singleProd?.NetWeight ?? singleProd?.Nwt ?? restoredWeight;
}

export function getListingStockLabel(product) {
  const ready = Number(product?.IsInReadyStock);
  if (product?.isInMemo === true || product?.stockStatus === "IN_MEMO" || ready === 2) return "In memo";
  if (product?.isInStock === true || product?.stockStatus === "IN_STOCK" || ready === 1) return "In stock";
  return null;
}
