"use client";

import { Box, InputBase } from "@mui/material";
import { SearchRounded } from "@mui/icons-material";
import { useState } from "react";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";

const Searchbar = ({ storeinit }) => {
  const { loginUserDetail } = useStore();
  const router = useNextRouterLikeRR();
  const [searchText, setSearchText] = useState("");

  const searchDataFucn = (searchValue) => {
    const value = searchValue?.trim();
    if (!value) return;

    const obj = {
      a: "",
      b: value,
      m: loginUserDetail?.MetalId ?? storeinit?.MetalId,
      d: loginUserDetail?.cmboDiaQCid ?? storeinit?.cmboDiaQCid,
      c: loginUserDetail?.cmboCSQCid ?? storeinit?.cmboCSQCid,
      f: {},
    };
    const encodeObj = btoa(JSON.stringify(obj));
    router.push(`/p/${encodeURIComponent(value)}?S=${encodeObj}`);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    searchDataFucn(searchText);
  };

  return (
    <Box
      component="form"
      onSubmit={handleSearch}
      sx={{ display: "flex", gap: 1.5, alignItems: "center", mb: 1.5, mt: 0.5, px: 1 }}
    >
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          height: 42,
          bgcolor: "#fdfbf8",
          border: "1px solid #e9e1d7",
          borderRadius: "999px",
          px: 2,
          boxShadow: "0 2px 10px rgba(115,97,72,0.03)",
          transition: "border-color .25s ease, box-shadow .25s ease",
          "&:hover": {
            borderColor: "#d8c9b4",
          },
          "&:focus-within": {
            borderColor: "#b9a382",
            boxShadow: "0 0 0 3px rgba(185,163,130,0.12)",
          },
        }}
      >
        <SearchRounded
          sx={{ color: "#a18b6b", mr: 1, fontSize: 22, cursor: "pointer" }}
          onClick={handleSearch}
        />
        <InputBase
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search necklaces, rings & more"
          inputProps={{ "aria-label": "search" }}
          sx={{
            flex: 1,
            fontSize: "15px",
            color: "#6b625c",
            "& input::placeholder": { color: "#92877c", opacity: 1 },
          }}
        />
      </Box>
    </Box>
  );
};

export default Searchbar;
