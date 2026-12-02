export function getProductPrice(product) {
  const prices = [
    product?.UnitCostWithMarkUp,
    product?.UnitCostWithmarkup,
    product?.TotalUnitCost,
    product?.UnitCostWithMarkUpIncTax,
    product?.UnitCost,
  ];
  const price = prices.map(Number).find((value) => Number.isFinite(value) && value > 0);
  return price ?? null;
}
