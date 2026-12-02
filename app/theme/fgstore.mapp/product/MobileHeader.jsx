import React, { useState, useEffect, useRef } from "react";
import { Box, Typography, IconButton, TextField, InputAdornment } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloseIcon from "@mui/icons-material/Close";
import BreadCrumbs from "./MobileBreadCrumb";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import { Search as SearchIcon } from "lucide-react";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import styles from "../MobileCatalog.module.css";

const MobileHeader = ({ result, afterFilterCount, showClearAllButton, afterCountStatus, IsBreadCumShow, menuDecode }) => {
  const GoBack = useNextRouterLikeRR().back;
  const router = useNextRouterLikeRR();
  const [searchOpen, setSearchOpen] = useState(false);
  const { loginUserDetail, storeInit } = useStore();
  const searchInputRef = useRef(null);

  const searchDataFucn = (searchValue) => {
    const value = searchValue?.trim();
    if (!value) return;

    const obj = {
      a: "",
      b: value,
      m: loginUserDetail?.MetalId ?? storeInit?.MetalId,
      d: loginUserDetail?.cmboDiaQCid ?? storeInit?.cmboDiaQCid,
      c: loginUserDetail?.cmboCSQCid ?? storeInit?.cmboCSQCid,
      f: {},
    };
    const encodeObj = btoa(JSON.stringify(obj));
    router.push(`/p/${encodeURIComponent(value)}?S=${encodeObj}`);
  };

  const handleSearch = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      searchDataFucn(searchInputRef.current.value);
    }
  };

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current.focus();
      }, 300);
    }
  }, [searchOpen]);

  return (
    <Box
      className={styles.catalogHeader}
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        backgroundColor: "var(--catalog-canvas)",
        borderBottom: "1px solid var(--catalog-line)",
        px: 1,
        py: 1.2,
        boxSizing: "border-box",
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden'
      }}
    >
      <Box sx={{ position: "relative", width: "100%", height: "40px", display: "flex", alignItems: "center" }}>
        <Box
          sx={{
            position: "absolute",
            left: 0,
            display: "flex",
            alignItems: "center",
            gap: 1,
            width: "calc(100% - 50px)",
            opacity: searchOpen ? 0 : 1,
            visibility: searchOpen ? "hidden" : "visible",
            transition: "opacity 0.3s ease, visibility 0.3s ease",
            zIndex: 1,
          }}
        >
          <IconButton aria-label="Back" size="small" onClick={GoBack} sx={{ color: "var(--catalog-ink)" }}>
            <ArrowBackIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1, overflow: "hidden" }}>
            <BreadCrumbs
              showClearAllButton={showClearAllButton}
              afterCountStatus={afterCountStatus}
              count={afterFilterCount}
              result={result}
              IsBreadCumShow={IsBreadCumShow}
              menuDecode={menuDecode}
            />
          </Box>
        </Box>
        <Box
          sx={{
            position: "absolute",
            right: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            width: searchOpen ? "100%" : "36px",
            height: "36px",
            transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            zIndex: 2,
          }}
        >
          <IconButton
            size="small"
            aria-label="Search catalog"
            onClick={() => setSearchOpen(true)}
            sx={{
              position: "absolute",
              right: 0,
              width: "36px",
              height: "36px",
              backgroundColor: "var(--catalog-pale)",
              color: "var(--catalog-accent-deep)",
              opacity: searchOpen ? 0 : 1,
              visibility: searchOpen ? "hidden" : "visible",
              transition: "opacity 0.2s ease, visibility 0.2s ease",
              "&:hover": {
                backgroundColor: "var(--catalog-tint)",
              },
            }}
          >
            <SearchIcon fontSize="14" />
          </IconButton>

          <TextField
            inputRef={searchInputRef}
            fullWidth
            onKeyDown={handleSearch}
            size="small"
            placeholder="Search products..."
            sx={{
              opacity: searchOpen ? 1 : 0,
              visibility: searchOpen ? "visible" : "hidden",
              transition: "opacity 0.3s ease 0.1s",
              "& .MuiOutlinedInput-root": {
                borderRadius: "50px",
                height: "38px",
                pr: 0.5,
                "& fieldset": {
                  borderColor: "var(--catalog-line)",
                },

                // 🔥 hover border (optional light)
                "&:hover fieldset": {
                  borderColor: "var(--catalog-line)",
                },

                // ❌ REMOVE BLUE FOCUS BORDER
                "&.Mui-focused fieldset": {
                  borderColor: "var(--catalog-line)",
                  borderWidth: "1px",
                },
              },

              // ❌ remove browser outline
              "& input": {
                outline: "none",
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton aria-label="Close search" size="small" onClick={() => setSearchOpen(false)} sx={{ color: "text.secondary" }}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Box>
      </Box>
    </Box>
  );
};

export default MobileHeader;
