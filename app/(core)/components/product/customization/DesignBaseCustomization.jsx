"use client";
import React from "react";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Box, Grid, Select, MenuItem, Typography } from "@mui/material";
import { LableField, MenuItemSx, SelectSx } from "./CustomField";
import SheetSelect from "./SheetSelect";

const sheetTrigger = ({ open, selectedLabel }) => (
  <Box
    onClick={open}
    sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 42, px: 1.5, bgcolor: "#fff", border: "1px solid #e6d6ea", borderRadius: "10px", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "var(--catalog-ink, #2b1727)", "&:active": { bgcolor: "#f6eef8" } }}
  >
    <span>{selectedLabel}</span>
    <KeyboardArrowDownIcon fontSize="small" sx={{ color: "var(--catalog-accent, #78266b)" }} />
  </Box>
);

const SheetField = ({ label, value, options, onChange }) => (
  <SheetSelect
    label={label}
    options={options}
    value={value}
    onChange={onChange}
    renderTrigger={sheetTrigger}
  />
);

/**
 * Shared design-based customization dropdowns (IsDesignBaseWeb = 1).
 * Used by every theme's product detail page so the behaviour lives in one place.
 *
 * onChange(e, type) receives type: "mt" | "dt" | "cs" | "size"; metal colour uses the
 * handleMetalWiseColorImg* callbacks.
 */
const DesignBaseCustomization = ({
  storeInit,
  singleProd,
  metalType,
  metalColor,
  metalColorName = "",
  isCartRestore = false,
  metalTypeCombo,
  metalColorCombo,
  diaQcCombo,
  selectDiaQc,
  csQcCombo,
  selectCsQC,
  SizeCombo,
  sizeData,
  onChange: onDesignChange,
  handleMetalWiseColorImg,
  handleMetalWiseColorImgWithFlag,
  showColorStoneCustomization = true,
  stacked = false,
  sheetSelect = false,
}) => {
  const fieldSize = stacked ? { xs: 12, sm: 12 } : { xs: 12, sm: 6 };
  const fieldSx = stacked && sheetSelect
    ? { minWidth: 0, p: 1.25, borderRadius: "14px", bgcolor: "var(--catalog-pale, #f6eef8)", border: "1px solid #eadcee" }
    : stacked
    ? {
      minWidth: 0,
      p: 1.5,
      border: "1px solid #e5e7eb",
      borderRadius: 2,
      bgcolor: "#fff",
    }
    : undefined;
  const labelSx = stacked && sheetSelect
    ? { fontSize: "11px", fontWeight: 700, color: "var(--catalog-muted, #8a7286)", textTransform: "uppercase", letterSpacing: "0.08em", mb: 0.75 }
    : stacked
    ? { fontSize: "13px", fontWeight: 600, color: "#475569", mb: 1 }
    : { fontSize: "14px", color: "#666", mb: 0.5 };

  return (
    <Box
      sx={{
        width: "100%",
        mt: stacked ? 0 : 2,
      }}
    >
      <Grid container spacing={2}>
        {metalTypeCombo?.length > 0 &&
          Number(storeInit?.IsMetalCustomization) === 1 && (
            <Grid
              item
              size={fieldSize}
              sx={fieldSx}
            >
              <Typography
                sx={labelSx}
              >
                Metal Type :
              </Typography>

              {Number(singleProd?.IsMrpBase) === 1 && !isCartRestore ? (
                <LableField
                  label={
                    metalTypeCombo?.find(
                      (ele) =>
                        ele?.Metalid == singleProd?.MetalPurityid,
                    )?.metaltype
                  }
                />
              ) : (
                sheetSelect ? (
                  <SheetField label="Metal Type" value={metalType || ""} options={metalTypeCombo.map((e) => ({ value: e.metaltype, label: e.metaltype }))} onChange={(e) => onDesignChange(e, "mt")} />
                ) : (
                <Select
                  fullWidth
                  value={metalType || ""}
                  onChange={(e) => onDesignChange(e, "mt")}
                  displayEmpty
                  renderValue={(selected) =>
                    selected || metalTypeCombo?.[0]?.metaltype
                  }
                  {...SelectSx}
                >
                  {metalTypeCombo.map((ele) => (
                    <MenuItem
                      key={ele.Metalid}
                      value={ele.metaltype}
                      sx={MenuItemSx}
                    >
                      {ele.metaltype}
                    </MenuItem>
                  ))}
                </Select>
                )
              )}
            </Grid>
          )}
        {(metalColorCombo?.length > 0 ||
          (isCartRestore && (metalColorName || metalColor))) && (
            <Grid
              item
              size={fieldSize}
              sx={fieldSx}
            >
              <Typography
                sx={labelSx}
              >
                Metal Color :
              </Typography>

              {isCartRestore && !metalColorCombo?.length ? (
                <LableField label={metalColorName || metalColor || "-"} />
              ) : Number(singleProd?.IsMrpBase) === 1 && !isCartRestore ? (
                <LableField
                  label={
                    metalColorCombo?.find(
                      (ele) => ele?.id == singleProd?.MetalColorid,
                    )?.metalcolorname
                  }
                />
              ) : (
                sheetSelect ? (
                  <SheetField label="Metal Color" value={metalColor || ""} options={(metalColorCombo || []).map((e) => ({ value: e.colorcode, label: e.metalcolorname }))} onChange={(e) => Number(storeInit?.IsColorWiseImages) === 1 ? handleMetalWiseColorImg(e) : handleMetalWiseColorImgWithFlag(e)} />
                ) : (
                <Select
                  {...SelectSx}
                  fullWidth
                  value={metalColor || ""}
                  onChange={(e) =>
                    Number(storeInit?.IsColorWiseImages) === 1
                      ? handleMetalWiseColorImg(e)
                      : handleMetalWiseColorImgWithFlag(e)
                  }
                  displayEmpty
                  renderValue={(selected) => {
                    if (!selected)
                      return metalColorCombo?.[0]?.metalcolorname;
                    return (
                      metalColorCombo?.find(
                        (x) => x.colorcode === selected,
                      )?.metalcolorname || ""
                    );
                  }}
                >
                  {metalColorCombo?.map((ele) => (
                    <MenuItem
                      sx={MenuItemSx}
                      key={ele.id}
                      value={ele.colorcode}
                    >
                      {ele.metalcolorname}
                    </MenuItem>
                  ))}
                </Select>
                )
              )}
            </Grid>
          )}
        {Number(storeInit?.IsDiamondCustomization) === 1 &&
          diaQcCombo?.length > 0 && (
            <Grid
              item
              size={fieldSize}
              sx={fieldSx}
            >
              <Typography
                sx={labelSx}
              >
                Diamond :
              </Typography>

              {Number(singleProd?.IsMrpBase) === 1 ? (
                <LableField label={singleProd?.DiaQuaCol} />
              ) : (
                sheetSelect ? (
                  <SheetField label="Diamond" value={selectDiaQc || ""} options={(diaQcCombo || []).map((e) => ({ value: `${e.Quality},${e.color}`, label: `${e.Quality},${e.color}` }))} onChange={(e) => onDesignChange(e, "dt")} />
                ) : (
                <Select
                  fullWidth
                  value={selectDiaQc || ""}
                  onChange={(e) => onDesignChange(e, "dt")}
                  displayEmpty
                  renderValue={(selected) => {
                    if (!selected) {
                      const d = diaQcCombo?.[0];
                      return `${d?.Quality},${d?.color}`;
                    }
                    return selected;
                  }}
                  {...SelectSx}
                >
                  {diaQcCombo?.map((ele) => (
                    <MenuItem
                      sx={MenuItemSx}
                      key={ele.QualityId}
                      value={`${ele.Quality},${ele.color}`}
                    >
                      {`${ele.Quality},${ele.color}`}
                    </MenuItem>
                  ))}
                </Select>
                )
              )}
            </Grid>
          )}
        {showColorStoneCustomization &&
          Number(storeInit?.IsCsCustomization) === 1 &&
          csQcCombo?.length > 0 && (
            <Grid
              item
              size={fieldSize}
              sx={fieldSx}
            >
              <Typography
                sx={labelSx}
              >
                Color Stone :
              </Typography>

              {Number(singleProd?.IsMrpBase) === 1 ? (
                <LableField label={singleProd?.CsQuaCol} />
              ) : (
                sheetSelect ? (
                  <SheetField label="Color Stone" value={selectCsQC || ""} options={(csQcCombo || []).map((e) => ({ value: `${e.Quality},${e.color}`, label: `${e.Quality}#${e.color}` }))} onChange={(e) => onDesignChange(e, "cs")} />
                ) : (
                <Select
                  fullWidth
                  value={selectCsQC || ""}
                  onChange={(e) => onDesignChange(e, "cs")}
                  displayEmpty
                  renderValue={(selected) => {
                    if (!selected) {
                      const cs = csQcCombo?.[0];
                      return `${cs?.Quality},${cs?.color}`;
                    }
                    return selected;
                  }}
                  {...SelectSx}
                >
                  {csQcCombo?.map((ele) => (
                    <MenuItem
                      sx={MenuItemSx}
                      key={ele.QualityId}
                      value={`${ele.Quality},${ele.color}`}
                    >
                      {`${ele.Quality}#${ele.color}`}
                    </MenuItem>
                  ))}
                </Select>
                )
              )}
            </Grid>
          )}
        {(SizeCombo?.rd?.length > 0 ||
          (Number(singleProd?.IsMrpBase) === 1 && singleProd?.DefaultSize)) && (
          <Grid
            item
            size={fieldSize}
            sx={fieldSx}
          >
            <Typography sx={labelSx}>
              Size :
            </Typography>

            {Number(singleProd?.IsMrpBase) === 1 ? (
              <LableField label={singleProd?.DefaultSize} />
            ) : (
              sheetSelect ? (
                <SheetField label="Size" value={sizeData || ""} options={(SizeCombo?.rd || []).map((e) => ({ value: e.sizename, label: e.sizename }))} onChange={(e) => onDesignChange(e, "size")} />
              ) : (
              <Select
                fullWidth
                value={sizeData || ""}
                onChange={(e) => onDesignChange(e, "size")}
                displayEmpty
                renderValue={(selected) => selected || SizeCombo?.rd?.[0]?.sizename}
                {...SelectSx}
              >
                {SizeCombo?.rd?.map(ele => (
                  <MenuItem sx={MenuItemSx} key={ele.id} value={ele.sizename}>
                    {ele.sizename}
                  </MenuItem>
                ))}
              </Select>
              )
            )}
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default DesignBaseCustomization;
