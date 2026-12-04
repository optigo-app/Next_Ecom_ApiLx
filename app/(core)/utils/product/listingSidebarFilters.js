const filterFlagNames = {
  brand: "brands",
  metaltype: "metal",
  ocassion: "occasion",
  gross: "grossweightfilter",
  grossweightrange: "grossweightfilter",
  netwt: "metalweightfilter",
  netweightrange: "metalweightfilter",
  metalweightrange: "metalweightfilter",
  diamondweightrange: "diamondweightfilter",
  colorstoneweightrange: "stoneweightfilter",
  stoneweightrange: "stoneweightfilter",
};

function normalizeFilterName(value) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function getListingFilterFlag(flags, name) {
  const key = normalizeFilterName(name);
  const flag = flags?.find((row) => normalizeFilterName(row?.FilterName) === key);
  return {
    visible: !flag || String(flag.IsVisible).trim() !== "0",
    label: String(flag?.DisplayName ?? "").trim(),
  };
}

export function getListingSidebarFilters(filters, flags) {
  if (!flags?.length) return filters;

  return filters?.flatMap((filter) => {
    const key = normalizeFilterName(filter.id || filter.Name);
    // SQLite uses the "theme" request key for facets built from the style column.
    const name = key === "theme" && normalizeFilterName(filter.Fil_DisName) === "style"
      ? "style"
      : filterFlagNames[key] || key;
    const { visible, label } = getListingFilterFlag(flags, name);
    if (!visible) return [];
    return [label ? { ...filter, sidebarLabel: label } : filter];
  });
}
