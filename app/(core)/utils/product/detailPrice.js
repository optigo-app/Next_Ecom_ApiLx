function priceNumber(value) {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function getDetailPriceAmounts({ activeArticle, singleProd, singleProd1, displayArticle }) {
  const products = activeArticle ? [activeArticle] : [singleProd1, singleProd, displayArticle].filter(Boolean);
  const product = products.find((row) => priceNumber(row.FinalAmount) !== null)
    || products.find((row) => priceNumber(row.UnitCostWithmarkup ?? row.UnitCostWithMarkUp ?? row.TotalUnitCost ?? row.UnitCostWithMarkUpIncTax ?? row.UnitCost) !== null);
  const original = priceNumber(product?.UnitCostWithmarkup ?? product?.UnitCostWithMarkUp ?? product?.TotalUnitCost ?? product?.UnitCostWithMarkUpIncTax ?? product?.UnitCost);
  const selling = priceNumber(product?.FinalAmount) ?? original;
  return { product, selling, original, discounted: selling !== null && original !== null && original > selling };
}
