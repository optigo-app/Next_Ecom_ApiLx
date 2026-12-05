"use client";

import { Box } from "@mui/material";
import CustomizationOptions from "./CustomizationOptions";
import { getMetalSwatch } from "./metalSwatch";

function DesignField({ title, columns, options = [], value, onChange, fixedLabel }) {
  const readOnly = fixedLabel !== undefined;
  const tiles = readOnly ? [{ value: fixedLabel, label: fixedLabel }] : options;
  return (
    <CustomizationOptions
      title={title}
      columns={columns}
      options={tiles}
      value={readOnly ? fixedLabel : value || tiles[0]?.value}
      onChange={onChange}
      disabled={readOnly}
    />
  );
}

function stoneOptions(rows) {
  const pairs = rows.map(({ Quality, color }) => ({
    value: `${Quality},${color}`,
    label: `${Quality} · ${color}`,
  }));
  return [...new Map(pairs.map((pair) => [pair.value, pair])).values()];
}

export default function DesignBaseCustomization({
  storeInit,
  singleProd,
  metalType,
  metalColor,
  metalColorName = "",
  isCartRestore = false,
  metalTypeCombo = [],
  metalColorCombo = [],
  diaQcCombo = [],
  selectDiaQc,
  designDiamond,
  changeDesignDiamond,
  csQcCombo = [],
  selectCsQC,
  SizeCombo,
  sizeData,
  onChange: onDesignChange,
  handleMetalWiseColorImg,
  handleMetalWiseColorImgWithFlag,
  showColorStoneCustomization = true,
}) {
  const isFixedPrice = Number(singleProd?.IsMrpBase) === 1;
  const fixedMetal = isFixedPrice && !isCartRestore;
  const metalColors = (metalColorCombo ?? []).map((option) => {
    const label = option.metalcolorname || option.colorname || option.colorcode;
    return { value: option.colorcode, label, swatch: getMetalSwatch(label || "") };
  });
  const selectedColor = metalColors.find(({ value, label }) =>
    value === metalColor || String(label).toLowerCase() === String(metalColor).toLowerCase()
  )?.value ?? metalColor;
  const fixedMetalLabel = fixedMetal
    ? metalTypeCombo?.find(({ Metalid }) => Metalid == singleProd?.MetalPurityid)?.metaltype || metalType || "—"
    : undefined;
  let fixedColorLabel;
  if (isCartRestore && metalColors.length === 0) fixedColorLabel = metalColorName || metalColor;
  else if (fixedMetal) {
    fixedColorLabel = metalColorCombo?.find(({ id }) => id == singleProd?.MetalColorid)?.metalcolorname || metalColor || "—";
  }
  const changeField = (type) => (value) => onDesignChange({ target: { value } }, type);
  const changeColor = (value) => {
    const handler = Number(storeInit?.IsColorWiseImages) === 1
      ? handleMetalWiseColorImg
      : handleMetalWiseColorImgWithFlag;
    handler({ target: { value } });
  };

  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      {Number(storeInit?.IsMetalCustomization) === 1 && metalTypeCombo?.length > 0 && (
        <DesignField
          title="Metal"
          columns={2}
          value={metalType}
          options={metalTypeCombo.map(({ metaltype }) => ({ value: metaltype, label: metaltype }))}
          onChange={changeField("mt")}
          fixedLabel={fixedMetalLabel}
        />
      )}
      {(metalColors.length > 0 || (isCartRestore && (metalColorName || metalColor))) && (
        <DesignField
          title="Metal Color"
          value={selectedColor}
          options={metalColors}
          onChange={changeColor}
          fixedLabel={fixedColorLabel}
        />
      )}
      {designDiamond?.showOrigin && (
        <DesignField
          title="Diamond Origin"
          columns={2}
          value={designDiamond.origin.value}
          options={designDiamond.origins}
          onChange={(value) => changeDesignDiamond(value, designDiamond.quality.value)}
        />
      )}
      {designDiamond ? (
        <DesignField
          title="Diamond Quality"
          value={designDiamond.quality.value}
          options={designDiamond.qualityOptions}
          onChange={(value) => changeDesignDiamond(designDiamond.origin.value, value)}
        />
      ) : Number(storeInit?.IsDiamondCustomization) === 1 && diaQcCombo?.length > 0 && (
        <DesignField
          title="Diamond Quality"
          value={selectDiaQc}
          options={stoneOptions(diaQcCombo)}
          onChange={changeField("dt")}
          fixedLabel={isFixedPrice ? (singleProd?.DiaQuaCol || "—") : undefined}
        />
      )}
      {showColorStoneCustomization && Number(storeInit?.IsCsCustomization) === 1 && csQcCombo?.length > 0 && (
        <DesignField
          title="Color Stone"
          value={selectCsQC}
          options={stoneOptions(csQcCombo)}
          onChange={changeField("cs")}
          fixedLabel={isFixedPrice ? (singleProd?.CsQuaCol || "—") : undefined}
        />
      )}
      {(SizeCombo?.rd?.length > 0 || (isFixedPrice && singleProd?.DefaultSize)) && (
        <DesignField
          title="Size"
          columns={4}
          value={sizeData}
          options={(SizeCombo?.rd ?? []).map(({ sizename }) => ({ value: sizename, label: sizename }))}
          onChange={changeField("size")}
          fixedLabel={isFixedPrice ? (singleProd?.DefaultSize || "—") : undefined}
        />
      )}
    </Box>
  );
}
