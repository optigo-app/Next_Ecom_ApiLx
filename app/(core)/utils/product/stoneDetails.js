const isCenterStone = (row) => Number(row.IsCenterStone) === 1;
const isDiamond = (row) => Number(row.StoneTypeid) === 1;
const isMisc = (row) => Number(row.StoneTypeid) === 3 || row.D === "MISC";
const isColourOrMisc = (row) => Number(row.StoneTypeid) === 2 || isMisc(row);

function toStoneDetails(row) {
  return {
    F: row.ShapeName || row.Shape || row.F || "-",
    H: row.QualityName || row.Quality || row.H || "-",
    J: row.ColorName || row.Color || row.J || "-",
    L: row.MMsize || row.Size || row.SizeName || row.L || "-",
    M: Number(row.Pieces ?? row.Pcs ?? row.PcsCount ?? row.M ?? 0),
    N: Number(row.Wt || row.Weight || row.N || 0),
  };
}

export function getStoneDetails({ rd2, targetArticleId, diaList, csList }) {
  const materials = targetArticleId
    ? (rd2 ?? []).filter((row) => String(row.ArticleId || row.id) === String(targetArticleId))
    : [];
  const centerStones = materials.filter(isCenterStone);

  // Use the selected article's materials when the summary might still include its center stones.
  const dia = diaList?.length && !centerStones.some(isDiamond)
    ? diaList.filter((row) => !isCenterStone(row))
    : materials.filter((row) => isDiamond(row) && !isCenterStone(row)).map(toStoneDetails);
  const cs = csList?.length && !centerStones.some(isColourOrMisc)
    ? csList.filter((row) => !isCenterStone(row))
    : materials.filter((row) => isColourOrMisc(row) && !isCenterStone(row)).map((row) => ({
        ...toStoneDetails(row),
        D: isMisc(row) ? "MISC" : row.D || row.StoneTypeName || "",
      }));
  const solitaire = materials.some((row) => row.IsCenterStone != null)
    ? centerStones.map(toStoneDetails)
    : [...(diaList ?? []), ...(csList ?? [])].filter(isCenterStone).map(toStoneDetails);

  return { dia, cs, solitaire };
}
