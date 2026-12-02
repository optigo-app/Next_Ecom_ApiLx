import React from "react";
import { AppBar, Toolbar, IconButton, Typography, Box, Badge } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

export default function MobileNavbar({
  title,
  onClose
}) {
  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "white",
        color: "black",
        borderBottom: "1px solid #eee",
        top: 0
      }}
    >
      <Toolbar
        sx={{
          minHeight: 56,
          px: 1,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        {/* Left */}
        <IconButton
          edge="start"
          size="small"
          onClick={onClose}
          sx={{
            width: 34,
            height: 34,
            bgcolor: "var(--catalog-pale, #f6eef8)",
            color: "var(--catalog-accent, #78266b)",
            borderRadius: "10px",
          }}
        >
          <ArrowBackIcon sx={{ fontSize: 19 }} />
        </IconButton>
        {/* Center Logo */}
        <Typography
          variant="subtitle1"
          sx={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            fontWeight: 800,
            fontSize: 13,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--catalog-accent-deep, #59194f)",
          }}
        >
          {title}
        </Typography>
        <Box>

        </Box>
      </Toolbar>
    </AppBar>
  );
}
