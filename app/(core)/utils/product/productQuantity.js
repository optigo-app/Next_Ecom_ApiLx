export const MAX_PRODUCT_QUANTITY = 999;

export function clampProductQuantity(value) {
  return Math.min(MAX_PRODUCT_QUANTITY, Math.max(1, parseInt(value, 10) || 1));
}
