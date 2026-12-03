"use client";
import { useEffect, useState } from "react";
import { Box, Chip, Skeleton } from "@mui/material";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import { GETProductType } from "@/app/(core)/utils/API/GETProductType/GETProductType";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import Cookies from "js-cookie";
// import { GetCacheList, BookCache } from "@/app/(core)/utils/API/Cache/CacheApi";
// import { normalizeALC, buildAlbumCacheKey, findMatchingCacheEntry, getPricingContext, processAlbumImages } from "@/app/(core)/cache_utility/CacheBuilder";
// import { getSession } from "@/app/(core)/utils/FetchSessionData";

const getProductTypeCached = async (finalID) => {
  if (typeof window === "undefined") return null;

  const stored = sessionStorage.getItem("productTypes");

  if (stored) {
    return JSON.parse(stored);
  }

  const res = await GETProductType(finalID);
  const data = res?.Data?.rd || [];

  sessionStorage.setItem("productTypes", JSON.stringify(data));

  return data;
};

function ProductTypeBar({ storeinit }) {
  const { loginUserDetail, islogin } = useStore();
  const navigate = useNextRouterLikeRR().push;
  const [types, setTypes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const visiterID = Cookies.get("visiterId");
  const finalID = storeinit?.IsB2BWebsite === 0 ? (islogin === false ? visiterID : loginUserDetail?.id || "0") : loginUserDetail?.id || "0";

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setIsLoading(true);
      try {
        const data = await getProductTypeCached(finalID);
        if (active) setTypes(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Unable to load product types:", error);
        if (active) setTypes([]);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, [finalID]);

  const chipPalettes = [
    {
      bg: "#FFF7ED",
      border: "#F3D8B8",
      color: "#986B38",
      icon: "#C49A62",
      hover: "#FCEBD8",
    },
    {
      bg: "#FFF1F3",
      border: "#F5D0D7",
      color: "#A45D70",
      icon: "#D78A9C",
      hover: "#FCE3E8",
    },
    {
      bg: "#F5F1FF",
      border: "#DDD2F5",
      color: "#78619F",
      icon: "#A18ACB",
      hover: "#EBE3FC",
    },
    {
      bg: "#EFF9F5",
      border: "#CDE9DC",
      color: "#568773",
      icon: "#83BBA1",
      hover: "#E0F3EA",
    },
    {
      bg: "#F0F7FF",
      border: "#D1E3F6",
      color: "#557A9F",
      icon: "#82A9CF",
      hover: "#E2F0FF",
    },
    {
      bg: "#FFF5EE",
      border: "#F2D9C9",
      color: "#A87555",
      icon: "#D3A080",
      hover: "#FCEBDD",
    },
  ];

  const handleChipClick = (item) => {
    const typeId = item?.ProductTypeId;
    const typeName = item?.ProductTypeName?.trim();
    if (!typeName || typeId == null) return;
    const finalData = {
      menuname: typeName,
      FilterKey: "Producttypeid",
      FilterVal: typeId,
      FilterKey1: "",
      FilterVal1: "",
      FilterKey2: "",
      FilterVal2: "",
    };
    sessionStorage.setItem("menuparams", JSON.stringify(finalData));
    const menuEncoded = `${typeId}/${finalData.FilterKey}`;
    navigate(
      `/p/${encodeURIComponent(typeName)}/${encodeURIComponent(typeId)}/?M=${btoa(menuEncoded)}`
    );
  };

  const namedTypes = types.filter(
    (t) => typeof t?.ProductTypeName === "string" && t.ProductTypeName.trim()
  );

  if (!isLoading && namedTypes.length === 0) return null;

  return (
    <Box
      aria-label="Product types"
      aria-busy={isLoading}
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        overflowX: "auto",
        gap: 0.75,
        mb: 1.25,
        px: 1,
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      {[0, 1].map((row) => (
        <Box
          key={row}
          sx={{ display: "flex", gap: 0.75, width: "max-content", px: 0, flexShrink: 0 }}
        >
          {isLoading
            ? Array.from(new Array(6)).map((_, i) => (
              <Skeleton
                key={i}
                variant="rounded"
                width={110}
                height={30}
                sx={{
                  borderRadius: "999px",
                  flexShrink: 0,
                  bgcolor: "#f1ece6",
                }}
              />
            ))
            :
            // types.filter((_, index) => index % 2 === row).map((item) => (
            //   <Chip
            //     key={item.ProductTypeId}
            //     label={item.ProductTypeName}
            //     clickable
            //     variant="outlined"
            //     icon={<DiamondOutlinedIcon fontSize="small" />}
            //     sx={{
            //       borderRadius: "999px",
            //       px: 0.5,
            //       height: 30,
            //       flexShrink: 0,
            //       fontWeight: 500,
            //       fontSize: "11px",
            //       color: "#3d373dff",
            //       bgcolor: "rgba(239, 213, 243, 0.38)",
            //       borderColor: "rgba(237, 186, 245, 1)",
            //       "& .MuiChip-icon": { color: "rgba(240, 141, 255, 0.76)", ml: "5px", fontSize: 16 },
            //       "& .MuiChip-label": { px: 1 },
            //       transition: "background-color .25s ease, border-color .25s ease",
            //       "&:hover, &.Mui-focusVisible": { bgcolor: "#f5efe5", borderColor: "#d8c9b4" },
            //     }}
            //   />
            // ))
            namedTypes
              .map((item, index) => ({ item, index }))
              .filter(({ index }) => index % 2 === row)
              .map(({ item, index }) => {
                const palette = chipPalettes[index % chipPalettes.length];

                return (
                  <Chip
                    key={item.ProductTypeId}
                    label={item.ProductTypeName}
                    clickable
                    onClick={() => handleChipClick(item)}
                    variant="outlined"
                    icon={<DiamondOutlinedIcon />}
                    sx={{
                      height: 31,
                      flexShrink: 0,
                      borderRadius: "999px",
                      px: 0.5,

                      fontSize: "11px",
                      fontWeight: 550,
                      letterSpacing: "0.1px",

                      color: palette.color,
                      bgcolor: palette.bg,
                      borderColor: palette.border,

                      borderWidth: "1px",

                      "& .MuiChip-icon": {
                        color: palette.icon,
                        fontSize: 15,
                        ml: "6px",
                        transition: "transform .25s ease",
                      },

                      "& .MuiChip-label": {
                        px: 1,
                      },

                      transition: `
            background-color .25s ease,
            border-color .25s ease,
            box-shadow .25s ease,
            transform .25s ease
          `,

                      "&:hover": {
                        bgcolor: palette.hover,
                        borderColor: palette.icon,
                        boxShadow: `0 2px 8px ${palette.border}80`,
                        transform: "translateY(-1px)",

                        "& .MuiChip-icon": {
                          transform: "scale(1.12)",
                        },
                      },

                      "&:active": {
                        transform: "scale(0.97)",
                      },

                      "&.Mui-focusVisible": {
                        outline: `2px solid ${palette.icon}`,
                        outlineOffset: 2,
                      },
                    }}
                  />
                );
              })
          }
        </Box>
      ))}
    </Box>
  );
}
export default ProductTypeBar;
