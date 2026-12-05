"use client";

import { Box, Button, Drawer, IconButton, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CustomizationOptions from "./CustomizationOptions";
import SolitaireCustomization from "./SolitaireCustomization";

const metalSwatches = [
  [/\brose\b|\bpink\b|^rg$/, "linear-gradient(165deg, #fff0e9, #e4a994 56%, #db9a82)"],
  [/\bwhite\b|\bsilver\b|\bplatinum\b|^w$/, "linear-gradient(165deg, #fafbfc, #d8dde3 54%, #bdc6d0)"],
  [/\bgreen\b/, "linear-gradient(165deg, #f0f1d6, #b9c299 58%, #a3af83)"],
  [/\bblack\b|\bgunmetal\b/, "linear-gradient(165deg, #787d85, #49505b 58%, #363c45)"],
  [/\byellow\b|\bgold\b|^y$/, "linear-gradient(165deg, #fff3d3, #ebcc87 56%, #d9b76b)"],
];
const neutralSwatch = "linear-gradient(165deg, #f7f5f1, #dbd8d2 55%, #c6c1ba)";

function getMetalSwatch(label) {
  const color = label.trim().toLowerCase();
  return metalSwatches.find(([match]) => match.test(color))?.[1] ?? neutralSwatch;
}

const metalKey = (option) => String(option?.MetalTypeId ?? option?.MetalType ?? "");
const colorKey = (option) => String(option?.MetalColorId ?? option?.MetalColor ?? "");

export default function ArticleCustomizerPanel({
  open, onClose, onExited, anchor = "right", sheetClassName, priceLabel, articleLabel,
  metalCombos, selectedMetal, onMetalChange, origins, selectedOrigin, onOriginChange,
  qualityCombos, selectedQuality, onQualityChange, sizes, selectedSize, onSizeChange,
  solitaireOptions, onSolitaireChange, solitaireAvailability, onConfirm, canConfirm, children,
}) {
  const bottom = anchor === "bottom";
  const metals = [...new Map(metalCombos.map((option) => [metalKey(option), option])).values()];
  const colorCombos = metalCombos.filter((option) => metalKey(option) === metalKey(selectedMetal));
  const selectMetal = (key) => {
    const candidates = metalCombos.filter((option) => metalKey(option) === key);
    onMetalChange(candidates.find((option) => colorKey(option) === colorKey(selectedMetal)) ?? candidates[0]);
  };

  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      slotProps={{ paper: { "aria-label": "Customize your piece", className: sheetClassName }, transition: { onExited } }}
      sx={{ zIndex: 99999, "& .MuiDrawer-paper": {
        width: bottom ? "100%" : { xs: "100%", sm: "600px" },
        maxHeight: bottom ? "88dvh" : undefined,
        height: bottom ? "auto" : "100%",
        borderRadius: bottom ? "16px 16px 0 0" : 0,
        display: "flex", flexDirection: "column", bgcolor: "#fff", color: "#202020",
      } }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1, px: { xs: 2, sm: 3 }, py: 2, borderBottom: "1px solid #e8e8e8", flexShrink: 0 }}>
        <Box>
          <Typography component="h2" sx={{ fontWeight: 650, fontSize: 19 }}>Customize your piece</Typography>
          {(articleLabel || priceLabel) && (
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.25, flexWrap: "wrap", mt: 0.5 }}>
              {priceLabel && <Typography sx={{ fontSize: 17, fontWeight: 650 }}>{priceLabel}</Typography>}
              {articleLabel && <Typography sx={{ fontSize: 12, color: "#616161" }}>{articleLabel}</Typography>}
            </Box>
          )}
        </Box>
        <IconButton aria-label="Close customization" onClick={onClose} sx={{ color: "#262626", width: 42, height: 42 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehaviorY: "contain", px: { xs: 2, sm: 3 }, py: 2.5, display: "grid", alignContent: "start", gap: 2.5 }}>
        {metals.length === 0 && <Typography role="status" sx={{ fontSize: 14 }}>Loading customization options…</Typography>}
        <CustomizationOptions title="Metal" columns={2} value={metalKey(selectedMetal)} onChange={selectMetal}
          options={metals.map((option) => ({ value: metalKey(option), label: option.MetalType || "Metal" }))} />
        <CustomizationOptions title="Metal Color" value={colorKey(selectedMetal)}
          onChange={(key) => onMetalChange(colorCombos.find((option) => colorKey(option) === key))}
          options={colorCombos.filter((option) => option.MetalColor).map((option) => ({
            value: colorKey(option), label: option.MetalColor, note: option.inStockLabel,
            swatch: getMetalSwatch(option.MetalColor),
          }))} />
        <CustomizationOptions title="Diamond Origin" columns={2} value={selectedOrigin} onChange={onOriginChange}
          options={origins.map((origin) => ({ value: origin, label: origin }))} />
        <CustomizationOptions title="Diamond Quality" value={selectedQuality} onChange={onQualityChange}
          options={qualityCombos.map((option) => ({ value: `${option.Quality}-${option.Color}`, label: [option.Quality, option.Color].filter(Boolean).join(" · "), note: option.inStockLabel }))} />
        <SolitaireCustomization options={solitaireOptions} onChange={onSolitaireChange} availability={solitaireAvailability} />
        <CustomizationOptions title="Size" columns={4} value={selectedSize} onChange={onSizeChange}
          options={sizes.map((option) => ({ value: option.size, label: option.size, note: option.inStockLabel }))} />
        {children}
      </Box>

      <Box sx={{ px: { xs: 2, sm: 3 }, py: 1.75, pb: "calc(14px + env(safe-area-inset-bottom, 0px))", borderTop: "1px solid #e8e8e8", flexShrink: 0 }}>
        <Button fullWidth variant="contained" disableElevation onClick={onConfirm} disabled={!canConfirm}
          sx={{ minHeight: 48, bgcolor: "#202020", color: "#fff", borderRadius: "5px", textTransform: "none", fontWeight: 650, "&:hover": { bgcolor: "#3a3a3a" } }}>
          Confirm Customisation
        </Button>
      </Box>
    </Drawer>
  );
}
