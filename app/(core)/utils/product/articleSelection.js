/** Resolve the exact article behind both desktop and custom mobile drawers. */
export function selectCustomizationArticle({ articles, stones, size, origin, diamondQuality }) {
  const [quality = "", color = ""] = String(diamondQuality ?? "").split("-");
  const normalize = (value) => String(value ?? "").trim().toUpperCase();
  const matchesQuality = (article) => {
    if (!quality || !color) return true;
    const stone = stones.find((row) => String(row.ArticleId) === String(article.ArticleId) && Number(row.StoneTypeid) === 1);
    return normalize(stone?.Quality) === normalize(quality) && normalize(stone?.Color) === normalize(color);
  };
  return articles.find((article) => article.Size === size && article.MaterialTypeName === origin && matchesQuality(article))
    || articles.find((article) => article.MaterialTypeName === origin && matchesQuality(article))
    || articles.find((article) => article.Size === size && matchesQuality(article))
    || (!quality ? articles[0] : null)
    || null;
}
