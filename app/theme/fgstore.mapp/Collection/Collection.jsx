"use client";
import React, { useMemo } from "react";
import { Box, Typography, Skeleton } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import { useWebContentManagement } from "@/app/(core)/hooks/webContentManagement/webContentManagement.client";

const TINTS = [
  "linear-gradient(160deg,#f8e1ef,#e8c9dc)",
  "linear-gradient(160deg,#f2e7f4,#dcc6e2)",
  "linear-gradient(160deg,#fbeee3,#efd3bd)",
  "linear-gradient(160deg,#e9eefb,#cfd9f1)",
];

const CollectionBlock = ({ item, index, onClick }) => {
  const hasImage = Boolean(item?.imageUrl);
  return (
    <Box
      onClick={onClick}
      sx={{
        position: "relative",
        width: "100%",
        aspectRatio: "4 / 5",
        overflow: "hidden",
        cursor: "pointer",
        background: hasImage ? "#f3ecf4" : TINTS[index % TINTS.length],
      }}
    >
      {hasImage && (
        <Box
          component="img"
          src={encodeURI(item.imageUrl)}
          alt={item.name}
          loading={index < 2 ? "eager" : "lazy"}
          onError={(e) => (e.currentTarget.style.display = "none")}
          sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      )}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: hasImage
            ? "linear-gradient(180deg, rgba(30,8,27,0) 40%, rgba(30,8,27,0.72) 100%)"
            : "none",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          px: 2,
          pb: 3.5,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          color: hasImage ? "#fff" : "#2b1727",
        }}
      >
        <Typography
          sx={{
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 26,
            lineHeight: 1.15,
            textShadow: hasImage ? "0 1px 10px rgba(0,0,0,0.35)" : "none",
          }}
        >
          {item?.name}
        </Typography>
        <Box
          sx={{
            mt: 1.75,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.75,
            px: 2.75,
            py: 1.1,
            borderRadius: "999px",
            fontSize: 12.5,
            fontWeight: 700,
            letterSpacing: 0.4,
            bgcolor: "#fff",
            color: "var(--catalog-accent-deep, #59194f)",
            boxShadow: "0 6px 16px rgba(0,0,0,0.18)",
          }}
        >
          Explore Collection
          <ArrowForwardIcon sx={{ fontSize: 15 }} />
        </Box>
      </Box>
    </Box>
  );
};

export default function Collection() {
  const { push } = useNextRouterLikeRR();
  const { collections, loading, isError } = useWebContentManagement();

  const items = useMemo(
    () => [...(Array.isArray(collections) ? collections : [])].sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0)),
    [collections],
  );

  const open = (name) => {
    const data = { menuname: name, FilterKey: "Collection", FilterVal: name, FilterKey1: "", FilterVal1: "", FilterKey2: "", FilterVal2: "" };
    sessionStorage.setItem("menuparams", JSON.stringify(data));
    const q = [data.FilterVal, data.FilterVal1, data.FilterVal2].join(",");
    push(`/p/${data.menuname}/${data.FilterVal}/?M=${btoa(`${q}/${data.FilterKey}`)}`);
  };

  return (
    <Box sx={{ bgcolor: "#fff", minHeight: "100dvh", pb: "calc(110px + env(safe-area-inset-bottom))" }}>
      {loading ? (
        [0, 1].map((i) => <Skeleton key={i} variant="rectangular" sx={{ width: "100%", height: "auto", aspectRatio: "4 / 5" }} />)
      ) : isError || items.length === 0 ? null : (
        items.map((item, i) => (
          <CollectionBlock key={item?.recordId || item?.masterId || item?.name || i} item={item} index={i} onClick={() => open(item?.name)} />
        ))
      )}
    </Box>
  );
}
