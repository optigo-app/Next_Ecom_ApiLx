/** Resolve the exact article behind both desktop and custom mobile drawers. */
export function selectCustomizationArticle({ articles, stones, size, origin, diamondQuality }) {
  const normalize = (value) => String(value ?? "").trim().toUpperCase();
  const quality = normalize(diamondQuality);
  const matchesQuality = (article) => {
    if (!quality) return true;
    return stones.some((row) =>
      String(row.ArticleId) === String(article.ArticleId) &&
      Number(row.StoneTypeid) === 1 &&
      `${normalize(row.Quality)}-${normalize(row.Color)}` === quality,
    );
  };
  return articles.find((article) => article.Size === size && article.MaterialTypeName === origin && matchesQuality(article))
    || articles.find((article) => article.MaterialTypeName === origin && matchesQuality(article))
    || articles.find((article) => article.Size === size && matchesQuality(article))
    || (!quality ? articles[0] : null)
    || null;
}
