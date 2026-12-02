'use client'
import React from "react";
import { AppBar, Toolbar, IconButton, Typography, Box, Badge } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import styles from "../../MobileCatalog.module.css";


export default function MobileNavbar() {
  const navigate = useNextRouterLikeRR();
  const { cartCountNum, wishCountNum } = useStore();


  const GoBack = () => {
    navigate.back();
  };

  const GoToCart = () => {
    navigate.push('/cartPage');
  }

  const GoToWishlist = () => {
    navigate.push('/myWishList');
  }


  return (
    <AppBar
      position="sticky"
      className={styles.nav}
      elevation={0}
      sx={{
        top: 0,
        width: "100%",
        zIndex: 1201,
        isolation: "isolate",
      }}
    >
      <Toolbar
        sx={{
          minHeight: { xs: 56, sm: 56 },
          px: 1,
          display: "flex",
          width: "100%",
          boxSizing: "border-box",
          justifyContent: "space-between",
        }}
      >
        {/* Left */}
        <IconButton edge="start" size="small"
          aria-label="Back to catalog"
          onClick={GoBack}
          sx={{ flex: "0 0 auto" }}
        >
          <ArrowBackIcon />
        </IconButton>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.25, flex: "0 0 auto", ml: "auto" }}>
          <IconButton size="small"
            aria-label="Open wishlist"
            onClick={GoToWishlist}
          >

            <Badge
              badgeContent={wishCountNum}
              color="primary"
              overlap="circular"
              anchorOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
              sx={{
                "& .MuiBadge-badge": {
                  fontSize: "0.65rem",
                  height: "18px",
                  minWidth: "18px",
                  borderRadius: "50%",

                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",

                  padding: 0,            // ❌ remove paddingBottom
                  lineHeight: 1,         // 🔥 important

                  bgcolor: "var(--catalog-accent)",
                  color: "#fff",
                },
              }}
            >
              <FavoriteBorderIcon />
            </Badge>
          </IconButton>

          <IconButton size="small"
            aria-label="Open cart"
            onClick={GoToCart}
          >

            <Badge
              badgeContent={cartCountNum}
              color="primary"
              overlap="circular"
              anchorOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
              sx={{
                "& .MuiBadge-badge": {
                  fontSize: "0.65rem",
                  height: "18px",
                  minWidth: "18px",
                  borderRadius: "50%",

                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",

                  padding: 0,            // ❌ remove paddingBottom
                  lineHeight: 1,         // 🔥 important

                  bgcolor: "var(--catalog-accent)",
                  color: "#fff",
                },
              }}
            >
              <ShoppingBagOutlinedIcon />
            </Badge>
          </IconButton>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
