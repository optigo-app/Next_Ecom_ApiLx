import { Box, Button, Divider, Paper } from "@mui/material";
import { ArrowDownUp, Grid2X2, PanelTop, SlidersHorizontal } from "lucide-react";
import { isPriceHidden } from "@/app/(core)/utils/storeFlags";
import CustomSelect from "../detail/_detComponents/Select";

const ACCENT_DEEP = "#59194f";

const itemSx = {
  flex: 1,
  minWidth: 0,
  minHeight: 56,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "3px",
  borderRadius: 0,
  color: ACCENT_DEEP,
  fontSize: "11px",
  fontWeight: 650,
  lineHeight: 1.25,
  textTransform: "none",
  "&:hover": { bgcolor: "rgba(120,38,107,0.06)" },
};

export default function ActionIsland({
  imageView,
  onChangeView,
  onOpenFilter,
  filterOpen,
  hasFilters,
  sort,
  onSortChange,
  storeInit,
}) {
  const ViewIcon = imageView ? PanelTop : Grid2X2;
  const viewOptions = [
    { value: "grid", label: "Grid View", Icon: Grid2X2 },
    { value: "list", label: "List View", Icon: PanelTop },
  ];
  const sortOptions = [
    { value: "Recommended", label: "Recommended" },
    { value: "New", label: "New" },
    { value: "Trending", label: "Trending" },
    { value: "Bestseller", label: "Bestseller" },
    ...(Number(storeInit?.IsStockWebsite) === 1
      ? [
          { value: "In Stock", label: "In Stock" },
          { value: "In Memo", label: "In Memo" },
        ]
      : []),
    ...(!isPriceHidden(storeInit)
      ? [
          { value: "PRICE LOW TO HIGH", label: "Price: low to high" },
          { value: "PRICE HIGH TO LOW", label: "Price: high to low" },
        ]
      : []),
  ];

  return (
    <Paper
      component="nav"
      aria-label="Catalog tools"
      elevation={0}
      sx={{
        position: "fixed",
        zIndex: 1000,
        left: "50%",
        transform: "translateX(-50%)",
        bottom: "calc(14px + env(safe-area-inset-bottom))",
        width: "min(390px, calc(100% - 24px))",
        display: "flex",
        alignItems: "stretch",
        borderRadius: "16px",
        overflow: "hidden",
        border: "1px solid rgba(44,35,48,0.1)",
        bgcolor: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: "0 8px 26px rgba(67,32,57,0.18)",
      }}
    >
      <Box sx={{ flex: 1, display: "flex", minWidth: 0 }}>
        <CustomSelect
          label="View"
          options={viewOptions}
          value={imageView ? "list" : "grid"}
          onChange={(e) => (e.target.value === "list") !== Boolean(imageView) && onChangeView()}
          renderOptionEnd={(opt) => <opt.Icon size={24} aria-hidden="true" />}
          renderTrigger={({ open }) => (
            <Button type="button" sx={itemSx} onClick={open} aria-haspopup="dialog">
              <ViewIcon size={18} aria-hidden="true" />
              {imageView ? "List View" : "Grid View"}
            </Button>
          )}
        />
      </Box>

      <Divider orientation="vertical" flexItem sx={{ borderColor: "rgba(44,35,48,0.08)" }} />

      <Box sx={{ flex: 1, display: "flex", minWidth: 0 }}>
        <CustomSelect
          label="Sort By"
          options={sortOptions}
          value={sort}
          onChange={onSortChange}
          renderTrigger={({ open }) => (
            <Button type="button" sx={itemSx} onClick={open} aria-haspopup="dialog" aria-label="Sort products">
              <ArrowDownUp size={18} aria-hidden="true" />
              Sort by
            </Button>
          )}
        />
      </Box>

      <Divider orientation="vertical" flexItem sx={{ borderColor: "rgba(44,35,48,0.08)" }} />

      <Button sx={itemSx} onClick={onOpenFilter} aria-haspopup="dialog" aria-expanded={filterOpen}>
        <SlidersHorizontal size={18} aria-hidden="true" />
        {hasFilters ? "Filters active" : "Filter"}
      </Button>
    </Paper>
  );
}
