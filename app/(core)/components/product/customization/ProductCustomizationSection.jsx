"use client";
import React, { useRef, useState } from "react";
import { Box, Button, Chip, Drawer, IconButton, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DesignBaseCustomization from "./DesignBaseCustomization";
import SolitaireCustomization, { useSolitaireOptions } from "./SolitaireCustomization";
import { resolveProductStockStatus } from "@/app/(core)/utils/product/stockUtils";

/**
 * Single customization section for the product detail page of every theme.
 *
 *   IsDesignBaseWeb = 1 -> design-based option tiles (values are only stored; they go to the API
 *                          when the item is added to cart / wishlist)
 *   otherwise           -> article-based "Customize Design" button + the theme's article drawer
 *
 * Nothing is rendered until the mode is known (article rows loaded) so the two modes never flicker.
 * The article drawer differs per theme (stock labels etc.), so the theme passes it in as ArticleDrawer.
 */
const ProductCustomizationSection = ({
  storeInit,
  isDesignBase,
  isModeKnown,
  designProps = {},
  designBaseInDrawer = false,
  drawerAnchor = "right",
  ArticleDrawer,
  articleDrawerProps = {},
  solitaireCustomization,
  triggerClassName,
  triggerContent,
  sheetClassName,
}) => {
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const triggerRef = useRef(null);
  const isBottomDrawer = drawerAnchor === "bottom";
  const openCustomizer = () => {
    if (isBottomDrawer) triggerRef.current?.blur();
    setIsCustomizerOpen(true);
  };
  const closeCustomizer = () => setIsCustomizerOpen(false);
  const restoreFocus = () => triggerRef.current?.focus({ preventScroll: true });
  const enabled = Number(storeInit?.IsProductWebCustomization) === 1;
  const designArticleId = designProps.articleIdentity?.ArticleId || articleDrawerProps.defaultArticleId || articleDrawerProps.rd1?.[0]?.ArticleId;
  const designSolitaireOptions = useSolitaireOptions({
    open: enabled && isModeKnown && isDesignBase && (!designBaseInDrawer || isCustomizerOpen),
    enabled: solitaireCustomization?.enabled,
    articleId: designArticleId,
    rd2: articleDrawerProps.rd2,
    selection: solitaireCustomization?.selection,
  });
  const designArticle = designProps.articleIdentity ?? articleDrawerProps.rd1?.find((row) => String(row.ArticleId) === String(designArticleId));
  const { isInStock, isInMemo } = resolveProductStockStatus(designArticle);
  const designAvailability = isInStock ? "In Stock" : isInMemo ? "In Memo" : "Make to Order";
  const accentColor = isBottomDrawer ? "var(--catalog-accent)" : "#0b2f83";
  const accentDeep = isBottomDrawer ? "var(--catalog-accent-deep)" : "#082360";
  const accentSoft = isBottomDrawer ? "var(--catalog-pale)" : "#f1f5f9";
  const accentBorder = isBottomDrawer ? "var(--catalog-accent-border, #e3c9e0)" : "#d8e1ef";
  const accentInk = isBottomDrawer ? "var(--catalog-accent-deep)" : "#173b75";
  const hasDesignOptions =
    (Number(storeInit?.IsMetalCustomization) === 1 && designProps.metalTypeCombo?.length > 0) ||
    designProps.metalColorCombo?.length > 0 ||
    Boolean(designProps.designDiamond) ||
    (Number(storeInit?.IsDiamondCustomization) === 1 && designProps.diaQcCombo?.length > 0) ||
    (designProps.showColorStoneCustomization !== false &&
      Number(storeInit?.IsCsCustomization) === 1 && designProps.csQcCombo?.length > 0) ||
    designProps.SizeCombo?.rd?.length > 0;
  const metalColorLabel = designProps.metalColorCombo?.find(
    (option) =>
      String(option?.colorcode ?? "").toLowerCase() ===
        String(designProps.metalColor ?? "").toLowerCase() ||
      String(option?.metalcolorname ?? "").toLowerCase() ===
        String(designProps.metalColor ?? "").toLowerCase(),
  )?.metalcolorname;
  const selectedConfig = [
    {
      value: [
        designProps.metalType || (designProps.isCartRestore && designProps.metalTypeName),
        metalColorLabel || designProps.metalColor ||
          (designProps.isCartRestore && designProps.metalColorName),
      ]
        .filter(Boolean)
        .join(" · "),
    },
    { value: designProps.selectDiaQc?.replace(",", " / ") },
    {
      value:
        designProps.designDiamond?.originLabel ??
        (designProps.articleIdentity?.DiamondOrigin ||
          designProps.articleIdentity?.DiamondOriginName ||
          designProps.articleIdentity?.DiaOrigin),
    },
    {
      value:
        designProps.articleIdentity?.ArticleNo ||
        designProps.singleProd?.ArticleNo ||
        designProps.articleIdentity?.ArticleId,
      prefix: "Art# ",
    },
  ].filter((item) => item.value);

  return (
    <>
      {enabled && isModeKnown && isDesignBase && !designBaseInDrawer && (
        <>
          <DesignBaseCustomization storeInit={storeInit} {...designProps} />
          <SolitaireCustomization options={designSolitaireOptions} onChange={solitaireCustomization?.onChange} availability={designAvailability} />
        </>
      )}

      {enabled && isModeKnown && (!isDesignBase || designBaseInDrawer) && (
        <Box sx={{ width: "100%", mt: triggerClassName ? 0 : 3, mb: 0 }}>
          <Button
            ref={triggerRef}
            className={triggerClassName}
            fullWidth
            variant="outlined"
            onClick={openCustomizer}
            aria-haspopup="dialog"
            aria-label={triggerContent ? "Customize Design" : undefined}
            sx={{
              height: 48,
              borderRadius: "2px",
              fontSize: "14px",
              fontWeight: 500,
              color: "#0B2F83",
              borderColor: "#0B2F83",
              borderWidth: "1.5px",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              "&:hover": {
                borderColor: "#082360",
                backgroundColor: "#F0F4FC",
                borderWidth: "1.5px",
              },
            }}
          >
            {triggerContent ?? "Customize Design"}
          </Button>
        </Box>
      )}

      {enabled && isModeKnown && isDesignBase && designBaseInDrawer && (
        <Drawer
          anchor={drawerAnchor}
          open={isCustomizerOpen}
          onClose={closeCustomizer}
          slotProps={{
            paper: { "aria-label": "Customize your piece", className: sheetClassName },
            transition: isBottomDrawer ? { onExited: restoreFocus } : undefined,
          }}
          sx={{
            zIndex: isBottomDrawer ? (theme) => theme.zIndex.modal : undefined,
            "& .MuiDrawer-paper": {
              width: isBottomDrawer ? "100%" : { xs: "100%", sm: 560 },
              maxHeight: isBottomDrawer ? "min(86dvh, calc(100dvh - 72px))" : undefined,
              borderRadius: isBottomDrawer ? "20px 20px 0 0" : undefined,
              overflow: isBottomDrawer ? "visible" : undefined,
              maxWidth: "100%",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
            },
          }}
        >
          <Box sx={{
            px: 3, pt: isBottomDrawer ? 1.5 : 2.5, pb: 2, borderBottom: "1px solid #e5e7eb", bgcolor: "#fff", flexShrink: 0,
            "[data-storefront-theme='beluxjewel.web'] &": { py: 1.25 },
          }}>
            <Box sx={{
              display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2,
              "[data-storefront-theme='beluxjewel.web'] &": { mb: 0.5 },
            }}>
              <Typography sx={{
                fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", color: accentInk, textTransform: "uppercase",
                "[data-storefront-theme='beluxjewel.web'] &": { fontSize: 13, letterSpacing: "0.08em" },
              }}>
                Customize your piece
              </Typography>
              <IconButton
                aria-label="Close customization"
                onClick={closeCustomizer}
                sx={{
                  bgcolor: accentSoft, color: accentInk, width: 38, height: 38, "&:hover": { bgcolor: accentSoft },
                  ...(isBottomDrawer && {
                    position: "absolute", top: -56, left: "50%", transform: "translateX(-50%)",
                    width: 44, height: 44, bgcolor: "#fff", color: "#222", boxShadow: 3,
                    "&:hover": { bgcolor: "#fff" },
                  }),
                  "[data-storefront-theme='beluxjewel.web'] &": {
                    bgcolor: "var(--storefront-color-secondary-background)",
                    color: "var(--storefront-color-secondary-text)",
                    "&:hover": { bgcolor: "var(--storefront-color-secondary-background)" },
                  },
                }}
              >
                <CloseIcon />
              </IconButton>
            </Box>
            <Typography sx={{
              fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "#64748b", textTransform: "uppercase", mb: 1,
              "[data-storefront-theme='beluxjewel.web'] &": { mb: 0.5 },
            }}>
              Selected configuration
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {selectedConfig.map(({ value, prefix = "" }, index) => (
                <Chip
                  key={`${index}-${value}`}
                  label={`${prefix}${value}`}
                  size="small"
                  sx={{
                    borderRadius: 1,
                    bgcolor: prefix ? accentColor : "#fff",
                    color: prefix ? "#fff" : accentInk,
                    border: prefix ? "none" : `1px solid ${accentBorder}`,
                    fontWeight: 600,
                    fontSize: 11,
                    ...(prefix && {
                      "[data-storefront-theme='beluxjewel.web'] &": {
                        bgcolor: "var(--storefront-button-background)",
                        color: "var(--storefront-button-text)",
                      },
                    }),
                  }}
                />
              ))}
            </Box>
          </Box>
          <Box sx={{ p: { xs: 2, sm: 3 }, bgcolor: "#fff", flex: 1, minHeight: 0, overflowY: "auto", overscrollBehaviorY: "contain", display: "grid", alignContent: "start", gap: 2.5 }}>
            {isBottomDrawer && !hasDesignOptions && !designSolitaireOptions ? (
              <Typography sx={{ fontSize: 14, color: "#475569" }}>
                No customization options are available for this design.
              </Typography>
            ) : (
              <DesignBaseCustomization storeInit={storeInit} {...designProps} />
            )}
            <SolitaireCustomization options={designSolitaireOptions} onChange={solitaireCustomization?.onChange} availability={designAvailability} />
          </Box>
          <Box sx={{ p: 2.5, pb: isBottomDrawer ? "calc(20px + env(safe-area-inset-bottom))" : undefined, borderTop: "1px solid #e2e8f0", bgcolor: "#fff", flexShrink: 0 }}>
            <Button
              fullWidth
              variant="contained"
              onClick={() => {
                if (designSolitaireOptions) solitaireCustomization.onChange?.(designSolitaireOptions.selection);
                closeCustomizer();
              }}
              sx={{
                minHeight: 54,
                borderRadius: isBottomDrawer ? 2.5 : 2,
                bgcolor: accentColor,
                color: "#fff",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                boxShadow: isBottomDrawer ? "0 4px 16px rgba(89,25,79,0.22)" : "0 4px 16px rgba(11,47,131,0.2)",
                "&:hover": { bgcolor: accentDeep },
                "[data-storefront-theme='beluxjewel.web'] &": {
                  bgcolor: "var(--storefront-button-background)",
                  color: "var(--storefront-button-text)",
                  "&:hover": {
                    bgcolor: "var(--storefront-button-hover-background)",
                    color: "var(--storefront-button-hover-text)",
                  },
                },
              }}
            >
              Confirm customisation
            </Button>
          </Box>
        </Drawer>
      )}

      {ArticleDrawer && !isDesignBase && (
        <ArticleDrawer
          open={isCustomizerOpen}
          onClose={closeCustomizer}
          storeInit={storeInit}
          solitaireCustomization={solitaireCustomization}
          {...articleDrawerProps}
          anchor={drawerAnchor}
          sheetClassName={sheetClassName}
          onExited={isBottomDrawer ? restoreFocus : undefined}
        />
      )}
    </>
  );
};

export default ProductCustomizationSection;
