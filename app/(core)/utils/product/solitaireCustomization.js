import { resolveDiamondPriceSelection } from "./diamondPriceList.js";

const text = (value) => String(value ?? "").trim();

function weight(value) {
  const number = Number(value);
  return number > 0 && Number.isFinite(number) ? number.toFixed(3) : "";
}

export function getSolitaireOptions({ enabled, articleId, rd2, master, diamondPriceGroups, selection }) {
  if (Number(enabled) !== 1 || !articleId) return null;

  const centerStones = (rd2 ?? []).filter((stone) => (
    Number(stone.IsCenterStone) === 1 && String(stone.ArticleId || stone.id) === String(articleId)
  )).map((stone) => ({
    originId: stone.MaterialTypeId,
    origin: text(stone.MaterialTypeName) || "Natural",
    quality: text(stone.QualityName || stone.Quality || stone.H),
    color: text(stone.ColorName || stone.Color || stone.J),
    weight: weight(stone.Weight || stone.Wt || stone.N),
  }));
  if (!centerStones.length) return null;

  const selected = String(selection?.ArticleId) === String(articleId) ? selection : {};
  const firstStone = centerStones[0];
  const priced = resolveDiamondPriceSelection(diamondPriceGroups, {
    originId: selected.originId ?? (selected.SolitaireOrigin ? undefined : firstStone.originId),
    originName: selected.SolitaireOrigin ?? firstStone.origin,
    qualityValue: selected.qualityValue,
    qualityName: selected.SolitaireQuality ?? firstStone.quality,
    colorName: selected.SolitaireColor ?? firstStone.color,
  });
  const origins = [...new Set(centerStones.map((stone) => stone.origin))];
  const origin = priced?.origin.label ??
    (origins.includes(selected.SolitaireOrigin) ? selected.SolitaireOrigin : origins[0]);
  const originStones = centerStones.filter((stone) => stone.origin === origin);
  const qualities = [...new Set(originStones.map((stone) => stone.quality).filter(Boolean))];
  const qualityOptions = qualities.map((value) => {
    const colors = [...new Set(originStones.filter((stone) => stone.quality === value).map((stone) => stone.color).filter(Boolean))];
    return { value, label: [value, colors.join(" / ")].filter(Boolean).join(" · ") };
  });
  const quality = priced?.quality.Quality ??
    (qualities.includes(selected.SolitaireQuality) ? selected.SolitaireQuality : qualities[0]);
  const currentWeight = originStones.find((stone) => stone.quality === (quality ?? ""))?.weight ??
    (priced ? firstStone.weight : undefined);
  const masterWeights = Array.isArray(master) ? master.map((row) => weight(row?.WT)) : [];
  const weights = [...new Set([...masterWeights, currentWeight].filter(Boolean))].sort((a, b) => Number(a) - Number(b));
  const selectedWeight = weights.includes(selected.SolitaireWeight) ? selected.SolitaireWeight : currentWeight;

  return {
    originOptions: priced
      ? (priced.showOrigin ? priced.origins : [])
      : origins.map((value) => ({ value, label: value })),
    qualityOptions: priced?.qualityOptions ?? qualityOptions,
    weights,
    selection: {
      ArticleId: articleId,
      SolitaireOrigin: origin,
      SolitaireQuality: quality || undefined,
      SolitaireWeight: selectedWeight || undefined,
      ...(priced && {
        originId: priced.origin.value,
        qualityValue: priced.quality.value,
        SolitaireColor: priced.quality.color,
      }),
    },
  };
}

export function getSolitairePayload(selection, articleId = selection?.ArticleId) {
  if (!selection?.SolitaireOrigin || String(selection.ArticleId) !== String(articleId)) return {};
  return {
    SolitaireOrigin: selection.SolitaireOrigin,
    SolitaireQuality: selection.SolitaireQuality,
    SolitaireWeight: selection.SolitaireWeight,
    ...(selection.SolitaireColor && { SolitaireColor: selection.SolitaireColor }),
  };
}
