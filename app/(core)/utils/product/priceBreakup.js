import { getDetailPriceAmounts } from "./detailPrice.js";

const components = [
  ["Metal", ["Metal"], ["TotalMetalCost"], ["Metal_Cost"]],
  ["Diamond", ["Diamond"], ["TotalDiamondCost"], ["Diamond_Cost"]],
  ["Colour Stone", ["Colorstone"], ["TotalColorStoneCost"], ["ColorStone_Cost"]],
  ["Miscellaneous", ["Misc"], ["TotalMiscCost"], ["Misc_Cost"]],
  ["Making Charge", ["Making"], ["TotalMakingCost"], ["Labour_Cost"]],
  ["Other", ["Other", "CSSetting", "Diamondhandling", "DiaSetting"],
    ["TotalOtherCost", "TotalSettingCost", "TotalDiamondhandlingCost", "TotalCSSettingCost", "TotalDiaSettingCost"],
    ["Other_Cost", "Size_MarkUp", "DesignMarkUpAmount", "ColorStone_SettingCost", "Diamond_SettingCost", "Misc_SettingCost", "TotalDiamondhandlingCostWithMarkUp"]],
];

function sumCosts(products, fields) {
  const values = fields.map((key) => products.map((product) => product?.[key])
    .find((value) => value != null && value !== "" && Number.isFinite(Number(value))));
  return values.some((value) => value != null)
    ? values.reduce((sum, value) => sum + Number(value ?? 0), 0)
    : null;
}

export function getPriceBreakup(prices) {
  const { activeArticle, singleProd, singleProd1 } = prices;
  const { product, original, selling, discounted } = getDetailPriceAmounts(prices);
  const legacyProducts = activeArticle ? [activeArticle] : [singleProd1, singleProd];
  const rows = components.map(([label, keys, articleFields, designFields]) => {
    const legacy = sumCosts(legacyProducts, activeArticle ? articleFields : designFields);
    const before = discounted ? sumCosts([product], keys.map((key) => `Total${key}CostWithMarkUp`)) : null;
    const after = discounted ? sumCosts([product], keys.map((key) => `Total${key}CostWithDiscount`)) : null;
    return { label, amount: after ?? before ?? legacy, original: after !== null ? before : null };
  }).filter(({ amount, original }) => Boolean(amount) || Boolean(original));

  return { rows, total: selling, original: discounted ? original : null, savings: discounted ? original - selling : 0 };
}
