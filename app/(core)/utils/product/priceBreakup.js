import { getDetailPriceAmounts } from "./detailPrice.js";

const materials = [
  ["Metal", "TotalMetalCost", "Metal_Cost"],
  ["Diamond", "TotalDiamondCost", "Diamond_Cost"],
  ["Colour Stone", "TotalColorstoneCost", "ColorStone_Cost", "TotalColorStoneCost"],
  ["Misc", "TotalMiscCost", "Misc_Cost"],
  ["Solitaire", "SolitaireAmount"],
];

const makingBeforeDiscountFields = [
  "TotalDiaSettingCostWithMarkUp",
  "TotalCSSettingCostWithMarkUp",
  "TotalOtherCostWithMarkUp",
  "TotalMakingCostWithMarkUp",
  "TotalDiamondhandlingCost",
];

const makingAfterDiscountFields = [
  "TotalDiaSettingCostWithDiscount",
  "TotalCSSettingCostWithDiscount",
  "TotalOtherCostWithDiscount",
  "TotalMakingCostWithDiscount",
  "TotalDiamondhandlingCostWithDiscount",
];

function readCost(products, field) {
  const value = products.map((product) => product?.[field])
    .find((value) => value != null && value !== "" && Number.isFinite(Number(value)));
  return value === undefined ? null : Number(value);
}

function componentCost(products, field, base) {
  const markup = readCost(products, `${field}WithMarkUp`);
  const net = readCost(products, `${field}WithDiscount`);
  if (!markup && !net) return { original: base, amount: base };
  return { original: markup || base, amount: net ?? markup ?? base };
}

export function getPriceBreakup(prices) {
  const { activeArticle, singleProd, singleProd1, displayArticle } = prices;
  const { product, original, selling, discounted } = getDetailPriceAmounts(prices);
  const variants = activeArticle ? [activeArticle] : [singleProd1, singleProd, displayArticle];
  const products = [product, ...variants];
  const cost = (field, designField = field) => readCost(
    products, activeArticle ? field : designField,
  ) ?? 0;
  const sumCosts = (fields) => fields.reduce((total, field) => total + (readCost(products, field) ?? 0), 0);
  const findingDiscounted = readCost(products, "TotalFindingSettingCostWithDiscount");
  const findingOriginal = readCost(products, "TotalFindingSettingCostWithMarkUp")
    ?? readCost(products, "TotalFindingSettingCost")
    ?? findingDiscounted
    ?? 0;

  const rows = [
    ...materials.map(([label, field, designField, articleField = field]) => ({
      label,
      ...componentCost(products, field, cost(articleField, designField)),
    })),
    {
      label: "Making Charges",
      original: sumCosts(makingBeforeDiscountFields) + findingOriginal,
      amount: sumCosts(makingAfterDiscountFields) + (findingDiscounted ?? findingOriginal),
    },
  ].filter(({ amount, original }) => amount || original);

  return { rows, total: selling, original: discounted ? original : null, savings: discounted ? original - selling : 0 };
}
