"use client";

import {
  isPriceHidden,
  isStoreInitFlagEnabled,
} from "@/app/(core)/utils/storeFlags";
import React, { useState } from "react";
import { Box, Typography, Button } from "@mui/material";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ModeEditOutlineOutlinedIcon from "@mui/icons-material/ModeEditOutlineOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import ProductRemarkModal from "./ProductRemarkModal";
import QuantityStepper from "./QuantityStepper";
import ShoppingBagItemSpecifications from "./ShoppingBagItemSpecifications";
import ConfirmationDialog from "@/app/(core)/utils/Glob_Functions/ConfirmationDialog/ConfirmationDialog";
import useCurrency from "@/app/(core)/hooks/useCurrency";
import { formatTitleLine } from "@/app/(core)/utils/Glob_Functions/GlobalFunction";

const noImageFound = "/image-not-found.jpg";

export default function ShoppingBagItem({
  item,
  storeinit,
  currencyCode,
  formatter,
  isEditing,
  articleCustomizationEnabled = false,
  onStartEdit,
  onRemoveItem,
  onSaveProductRemark,
  onUpdateQty,
  isQtyUpdating = false,
  handleMoveToDetail,
}) {
  const articleFlagValue = storeinit?.IsArticleBasedCartCustomization;
  const { format: formatCurrency, code: dispCurrencyCode } = useCurrency();
  const isArticleCustomizationEnabled = articleCustomizationEnabled || (
    (articleFlagValue == null || articleFlagValue === ""
      ? process.env.NODE_ENV === "development"
      : isStoreInitFlagEnabled(storeinit, "articleBasedCartCustomization")) &&
    Number(storeinit?.IsProductWebCustomization) === 1
  );
  const router = useRouter();
  const isCartPage = usePathname() === "/cartPage";
  const { islogin } = useStore();
  const [isRemarkOpen, setIsRemarkOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const CDNDesignImageFolThumb = storeinit?.CDNDesignImageFolThumb;
  const fullImagePath = `${CDNDesignImageFolThumb}${item?.designno}~1.jpg`;

  const isInStock =
    (item?.StockId !== 0 && item?.StockId !== undefined && item?.StockId !== null) ||
    item?.IsInReadyStock === 1 ||
    item?.IsInReadyStock === "1" ||
    item?.IsInStock === 1 ||
    item?.IsInStock === "1" ||
    item?.IsMrpBase === 1 ||
    item?.isMrpBase === 1;

  const isMrpProduct =
    item?.IsMrpBase === 1 || item?.isMrpBase === 1 || (item?.StockId !== 0 && item?.StockId !== undefined && item?.StockId !== null);

  const itemPrice = item?.FinalCost || item?.UnitCostWithMarkUp || 0;

  return (
    <Box
      className={`testCheckout_itemCard ${isEditing ? "testCheckout_itemCard--editing" : ""}`}
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "110px minmax(0, 1fr)",
          sm: "150px minmax(0, 1fr) auto",
          md: "200px minmax(0, 1fr) auto",
          xl: "250px minmax(0, 1fr) auto",
        },
        gridTemplateAreas: { xs: '"image actions" "details details"', sm: '"image details actions"' },
        alignItems: "start",
        gap: { xs: 1.5, sm: 2 },
        borderBottom: "1px solid var(--tc-border-light, #f2f2f2)",
        position: "relative",
        transition: "background-color 0.2s ease",
        "&:hover": {
          bgcolor: "var(--tc-surface-muted, #fafafa)",
        },
      }}
    >
      {/* Product image */}
      <Box
        className="testCheckout_itemImageWrapper"
        onClick={() => handleMoveToDetail && handleMoveToDetail(item)}
        sx={{
          gridArea: "image",
          width: "100%",
          aspectRatio: "1 / 1",
          alignSelf: "stretch",
          position: "relative",
          overflow: "hidden",
          cursor: "pointer",
        }}
      >
        {/* In Stock Badge */}
        {isInStock && (
          <Box
            sx={{
              position: "absolute",
              top: { xs: 6, sm: 8 },
              left: { xs: 6, sm: 8 },
              bgcolor: "var(--tc-success, #2e7d32)",
              color: "var(--tc-surface, #fff)",
              fontSize: { xs: "0.6rem", sm: "0.68rem" },
              fontWeight: 700,
              letterSpacing: "0.4px",
              textTransform: "uppercase",
              px: { xs: 0.7, sm: 1 },
              py: 0.2,
              borderRadius: "3px",
              zIndex: 2,
              boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
            }}
          >
            In Stock
          </Box>
        )}

        <img
          src={item?.images || fullImagePath}
          alt={item?.TitleLine || item?.designno}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          onError={(e) => {
            const imgEl = e.target;
            if (!imgEl.dataset.triedFullImage && fullImagePath) {
              imgEl.src = fullImagePath;
              imgEl.dataset.triedFullImage = "true";
            } else if (!imgEl.dataset.triedNoImage) {
              imgEl.src = noImageFound;
              imgEl.dataset.triedNoImage = "true";
            }
          }}
          loading="lazy"
        />
      </Box>

      <Box sx={{ gridArea: "details", minWidth: 0, px: { xs: 1.5, sm: 0 }, pt: { sm: 2 }, pb: 2 }}>
        <Typography
          variant="subtitle1"
          onClick={() => handleMoveToDetail && handleMoveToDetail(item)}
          sx={{
            fontWeight: 600,
            fontSize: { xs: "0.88rem", sm: "1.05rem" },
            color: "var(--tc-text-body, #222)",
            letterSpacing: "0.2px",
            overflowWrap: "anywhere",
            cursor: "pointer",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          {formatTitleLine(item?.TitleLine) || item?.designno}
        </Typography>
        <ShoppingBagItemSpecifications item={item} storeinit={storeinit} />

        {/* Remarks display if present */}
        {item?.Remarks && (
          <Typography
            variant="body2"
            sx={{
              fontSize: "0.8rem",
              color: "var(--tc-text-faint, #777)",
              fontWeight: 600,
              fontStyle: "italic",
              mb: 1,
            }}
          >
            Remark: {item.Remarks}
          </Typography>
        )}

        {/* Action Buttons: EDIT (Hidden for MRP) & Add/Update Remark */}
        <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.2, mt: 1 }}>
          {!isMrpProduct && (
            <Button
              size="small"
              startIcon={<ModeEditOutlineOutlinedIcon sx={{ fontSize: "14px !important" }} />}
              onClick={() => onStartEdit(item)}
              sx={{
                px: 1.5,
                py: 0.35,
                fontSize: "0.75rem",
                fontWeight: 600,
                letterSpacing: "0.4px",
                textTransform: "uppercase",
                borderRadius: "4px",
                border: "1px solid var(--checkout-primary, #cca182)",
                bgcolor: isEditing ? "var(--checkout-primary, #cca182)" : "var(--checkout-primary-light, #faf4ee)",
                color: isEditing ? "var(--checkout-btn-color, #fff)" : "var(--checkout-primary-text, #9c6d48)",
                transition: "all 0.15s ease",
                "&:hover": {
                  bgcolor: "var(--checkout-primary, #cca182)",
                  color: "var(--checkout-btn-color, #fff)",
                },
              }}
            >
              {isArticleCustomizationEnabled ? "Edit Customization" : "Edit"}
            </Button>
          )}

          <Button
            size="small"
            startIcon={<RateReviewOutlinedIcon sx={{ fontSize: "14px !important" }} />}
            onClick={() => {
              if (!islogin) {
                router.push(`/LoginOption?LoginRedirect=${encodeURIComponent("/cartPage")}`);
              } else {
                setIsRemarkOpen(true);
              }
            }}
            sx={{
              px: 1.4,
              py: 0.35,
              fontSize: "0.75rem",
              fontWeight: 500,
              letterSpacing: "0.2px",
              textTransform: "none",
              borderRadius: "4px",
              border: "1px solid var(--tc-border, #e0e0e0)",
              color: "var(--tc-text-muted, #555)",
              bgcolor: "var(--tc-surface, #fff)",
              transition: "all 0.15s ease",
              "&:hover": {
                borderColor: "var(--tc-text-disabled, #999)",
                color: "var(--tc-text, #111)",
                bgcolor: "var(--tc-surface-subtle, #f7f7f7)",
              },
            }}
          >
            {item?.Remarks ? "Edit Note" : "Add Note"}
          </Button>
        </Box>
      </Box>

      <Box
        sx={{
          gridArea: "actions",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "flex-end",
          gap: { xs: 1, sm: 1.5 },
          minWidth: 0,
          pt: { xs: 1.5, sm: 2 },
          pr: { xs: 1.5, sm: 2.5 },
        }}
      >
        <QuantityStepper
          value={item?.Quantity || 1}
          disabled={isQtyUpdating}
          onChange={(next) => onUpdateQty && onUpdateQty(item, next)}
          sx={{ width: isCartPage ? 82 : undefined, height: isCartPage ? 30 : 34, borderRadius: "4px" }}
        />
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 0.4 }}>
          {!isPriceHidden(storeinit) && (
            <Typography sx={{ fontWeight: 700, fontSize: { xs: "0.95rem", sm: "1.05rem" }, color: "var(--tc-text-deep, #1a1a1a)", pt: 0.5 }}>
              {dispCurrencyCode ?? currencyCode} {formatCurrency(itemPrice)}
            </Typography>
          )}
          <Button
            size="small"
            startIcon={<DeleteOutlineIcon sx={{ fontSize: "16px !important" }} />}
            onClick={() => setIsDeleteModalOpen(true)}
            sx={{ minWidth: 0, px: 0.5, color: "var(--tc-text-muted, #555)", textTransform: "none", "&:hover": { color: "var(--tc-danger, #e53935)" } }}
          >
            Remove
          </Button>
        </Box>
      </Box>

      {/* Product Remark Modal */}
      <ProductRemarkModal
        open={isRemarkOpen}
        onClose={() => setIsRemarkOpen(false)}
        initialRemark={item?.Remarks}
        onSave={(remarkText) => onSaveProductRemark(item, remarkText)}
      />

      {/* Confirmation Dialog before Removal */}
      <ConfirmationDialog
        open={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={() => {
          setIsDeleteModalOpen(false);
          onRemoveItem(item);
        }}
        title="Remove Item"
        content="Are you sure you want to remove this item from your bag?"
      />
    </Box>
  );
}
