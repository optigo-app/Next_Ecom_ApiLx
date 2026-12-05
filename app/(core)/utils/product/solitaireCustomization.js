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
    qualityValue: stone.QualityId != null && stone.ColorId != null
      ? `${stone.QualityId},${stone.ColorId}` : undefined,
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
  const savedWeight = weight(selected.SolitaireWeight);
  const weights = [...new Set([...masterWeights, currentWeight, savedWeight].filter(Boolean))].sort((a, b) => Number(a) - Number(b));
  const selectedWeight = savedWeight || currentWeight;
  const matchingStone = originStones.find((stone) => stone.quality === quality);

  return {
    usesPriceList: Boolean(priced),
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
      originId: priced?.origin.value ?? matchingStone?.originId,
      qualityValue: priced?.quality.value ?? matchingStone?.qualityValue,
      ...(priced && {
        SolitaireColor: priced.quality.color,
      }),
    },
  };
}

export function getSolitairePayload(selection, articleId = selection?.ArticleId) {
  const typeId = Number(selection?.originId);
  if (!selection || String(selection.ArticleId) !== String(articleId) ||
    !text(selection.originId) || !Number.isInteger(typeId) || !selection.qualityValue) {
    return { SolTypeId: 0, SolQCid: 0, SolWt: 0 };
  }
  return {
    SolTypeId: typeId,
    SolQCid: selection.qualityValue,
    SolWt: selection.SolitaireWeight,
  };
}

export function getSavedSolitaireSelection(item, articleId) {
  if (Number(item?.isSolitairealterinweb ?? 1) !== 1) return null;
  const originId = item?.SolTypeId ?? item?.soltypeid;
  const qualityValue = item?.SolQCid ?? item?.solqcid;
  if (originId == null || !qualityValue || ["0", "0,0"].includes(text(qualityValue))) return null;
  return { ArticleId: articleId, originId, qualityValue, SolitaireWeight: weight(item.SolWt ?? item.solwt) };
}
