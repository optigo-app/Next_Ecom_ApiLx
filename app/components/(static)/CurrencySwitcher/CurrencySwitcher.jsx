"use client";

import { useEffect, useState } from "react";
import {
  Box,
  CircularProgress,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import CheckIcon from "@mui/icons-material/Check";
import useCurrency from "@/app/(core)/hooks/useCurrency";
import { useMaster } from "@/app/(core)/contexts/MasterProvider";
import { getCurrencyFlag } from "@/app/(core)/utils/Glob_Functions/Currency";
import { decodeEntities } from "@/app/(core)/utils/product/productListingHelpers";

const SymbolBadge = ({ symbol, size = 30, active = false }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: "50%",
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: size * 0.44,
      fontWeight: 700,
      color: active ? "#fff" : "inherit",
      backgroundColor: active ? "var(--hm-badge-bg, #1a1a1a)" : "rgba(127,127,127,0.14)",
      border: "1px solid rgba(127,127,127,0.25)",
      overflow: "hidden",
    }}
  >
    {symbol}
  </Box>
);

/**
 * Circular flag badge for a currency. Falls back to the plain symbol
 * badge for currencies that have no real-world country (QA1, P, …).
 */
const CurrencyBadge = ({ currency, size = 30, active = false }) => {
  const flag = getCurrencyFlag(currency);
  if (!flag) {
    return (
      <SymbolBadge
        symbol={decodeEntities(currency?.Currencysymbol || currency?.Currencycode || "?")}
        size={size}
        active={active}
      />
    );
  }
  return (
    <Box
      component="img"
      src={flag}
      alt={currency?.Currencycode || ""}
      sx={{
        width: size,
        height: size,
        borderRadius: "50%",
        flexShrink: 0,
        objectFit: "cover",
        border: "1px solid rgba(127,127,127,0.25)",
        backgroundColor: "rgba(127,127,127,0.14)",
      }}
    />
  );
};

/**
 * Navbar currency chip + right-side offset drawer (UI-only conversion).
 * Selecting a currency stores it in localStorage and instantly re-renders
 * every `useCurrency` consumer — API payloads stay in the base currency.
 */
const CurrencySwitcher = ({ color = "inherit" }) => {
  const { currency, code, select, list } = useCurrency();
  const { isMasterReady } = useMaster();
  const [open, setOpen] = useState(false);
  // Keep the first client render identical to the server's loading chip.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const items = list.length ? list : currency ? [currency] : [];
  const loading = !mounted || (!items.length && !isMasterReady);
  const unavailable = !loading && !items.length;

  return (
    <>
      <Box
        component="button"
        type="button"
        aria-label={loading ? "Loading currency" : unavailable ? "Currency unavailable" : "Change currency"}
        aria-busy={loading}
        disabled={loading || unavailable}
        onClick={() => setOpen(true)}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: 84,
          minHeight: 30,
          gap: 0.6,
          px: 1,
          py: 0.5,
          border: "1px solid currentColor",
          borderRadius: "999px",
          bgcolor: "transparent",
          color,
          cursor: "pointer",
          font: "inherit",
          lineHeight: 1,
          opacity: 0.85,
          transition: "opacity 0.2s ease",
          "&:hover": { opacity: 1 },
          "&:disabled": { cursor: "default" },
        }}
      >
        {loading ? (
          <CircularProgress size={14} thickness={4} color="inherit" aria-hidden="true" />
        ) : (
          <>
            {currency && <CurrencyBadge currency={currency} size={20} />}
            <Typography component="span" sx={{ fontSize: 12, fontWeight: 600, letterSpacing: 0.5 }}>
              {code || "Currency"}
            </Typography>
            {!unavailable && <KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
          </>
        )}
      </Box>

      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          "& .MuiDrawer-paper": {
            top: { xs: 56, sm: 72 },
            right: { xs: 8, sm: 16 },
            bottom: { xs: 8, sm: 16 },
            height: "auto",
            width: { xs: "88%", sm: 340 },
            maxWidth: 380,
            borderRadius: "12px",
            border: "1px solid rgba(0,0,0,0.08)",
            boxShadow: "0 16px 48px rgba(0,0,0,0.18)",
            backgroundColor: "#fff",
            color: "#1a1a1a",
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 2,
            py: 1.5,
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            position: "sticky",
            top: 0,
            bgcolor: "#fff",
            zIndex: 1,
          }}
        >
          <Typography sx={{ fontSize: 15, fontWeight: 700 }}>Currency</Typography>
          <IconButton aria-label="Close" size="small" onClick={() => setOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        <List disablePadding sx={{ py: 0.5, overflowY: "auto" }}>
          {items.length === 0 && (
            <Typography sx={{ px: 2, py: 3, fontSize: 13, color: "#777" }}>
              {loading ? "Loading currencies…" : "No currencies available"}
            </Typography>
          )}
          {items.map((c) => {
            const active = currency?.Currencyid === c?.Currencyid;
            return (
              <ListItemButton
                key={c?.Currencyid ?? c?.Currencycode}
                onClick={() => {
                  select(c);
                  setOpen(false);
                }}
                sx={{
                  px: 2,
                  py: 1.2,
                  gap: 1.5,
                  bgcolor: active ? "rgba(0,0,0,0.05)" : "transparent",
                  "&:hover": { bgcolor: "rgba(0,0,0,0.07)" },
                }}
              >
                <CurrencyBadge currency={c} active={active} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.25 }}>
                    {c?.Currencycode}
                    {c?.Currencyname ? ` · ${c.Currencyname}` : ""}
                  </Typography>
                </Box>
                {active && <CheckIcon sx={{ fontSize: 18, color: "var(--hm-text, #1a1a1a)" }} />}
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>
    </>
  );
};

export default CurrencySwitcher;
