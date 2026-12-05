const text = (value) => String(value ?? "").trim();
const normalize = (value) => text(value).toLowerCase();

export function getDiamondOriginPayload(value) {
  const id = text(value) === "-1" ? 0 : Number(value);
  return text(value) && Number.isInteger(id) ? { DiaTypeId: id, MaterialTypeId: id } : {};
}

export function getSavedDiamondOriginId(item) {
  return item?.DiaTypeId ?? item?.diatypeid ?? item?.MaterialTypeId ?? item?.materialtypeid ?? item?.DiamondTypeId;
}

export function groupDiamondPriceList(rows) {
  const origins = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const typeId = text(row?.TypeId);
    const origin = text(row?.TypeName) || (typeId === "-1" ? "Any" : "");
    const qualityId = text(row?.QualityId);
    const colorId = text(row?.ColorId);
    const quality = text(row?.Quality);
    const color = text(row?.color ?? row?.Color);
    if (!typeId || !origin || !qualityId || !colorId || !quality || !color) continue;

    const originId = typeId === "-1" || normalize(origin) === "any" ? "-1" : typeId;
    if (!origins.has(originId)) {
      origins.set(originId, {
        value: originId,
        label: originId === "-1" ? "Any" : origin,
        qualities: new Map(),
      });
    }
    const { qualities } = origins.get(originId);
    const value = `${qualityId},${colorId}`;
    if (!qualities.has(value)) {
      qualities.set(value, {
        value,
        label: `${quality} · ${color}`,
        QualityId: row.QualityId,
        ColorId: row.ColorId,
        Quality: quality,
        color,
      });
    }
  }

  return [...origins.values()].map((origin) => ({
    ...origin,
    qualities: [...origin.qualities.values()],
  }));
}

export function resolveDiamondPriceSelection(groups, {
  originId,
  originName,
  qualityValue,
  qualityName,
  colorName,
} = {}) {
  if (!groups?.length) return null;
  const findQuality = (group) => group.qualities.find((option) => option.value === qualityValue) ??
    group.qualities.find((option) => normalize(option.Quality) === normalize(qualityName) &&
      (!colorName || normalize(option.color) === normalize(colorName)));
  const origin = groups.find((group) => group.value === text(originId)) ??
    (text(originId) === "0" ? groups.find((group) => group.value === "-1") : undefined) ??
    groups.find((group) => normalize(group.label) === normalize(originName)) ??
    groups.find((group) => group.qualities.some((option) => option.value === qualityValue)) ??
    groups.find(findQuality) ??
    groups[0];
  const quality = findQuality(origin) ?? origin.qualities[0];
  return {
    origins: groups,
    origin,
    originLabel: origin.value === "-1" ? "" : origin.label,
    showOrigin: groups.some((group) => group.value !== "-1"),
    qualityOptions: origin.qualities,
    quality,
  };
}
