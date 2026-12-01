"use client";
import React, { useMemo } from "react";
import { Box } from "@mui/material";
import Headers from "./composable/Headers";
import { useNextRouterLikeRR } from "@/app/(core)/hooks/useLocationRd";
import { useWebContentManagement } from "@/app/(core)/hooks/webContentManagement/webContentManagement.client";

/* ---------- helpers ---------- */

const sortByOrder = (list) =>
    [...(Array.isArray(list) ? list : [])].sort(
        (a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0)
    );

/* ---------- component ---------- */

function Collection({ storeinit, initialWebContent }) {
    const { push } = useNextRouterLikeRR();

    const { collections, isError } = useWebContentManagement({ initialData: initialWebContent });

    

    const CollectionData = useMemo(() => sortByOrder(collections), [collections]);

    const handleNavigate = (name) => {
        let finalData = {
            menuname: name,
            FilterKey: "Collection",
            FilterVal: name,
            FilterKey1: "",
            FilterVal1: "",
            FilterKey2: "",
            FilterVal2: "",
        };
        sessionStorage.setItem("menuparams", JSON.stringify(finalData));
        const queryParameters1 = [finalData?.FilterKey && `${finalData.FilterVal}`, finalData?.FilterKey1 && `${finalData.FilterVal1}`, finalData?.FilterKey2 && `${finalData.FilterVal2}`].filter(Boolean).join("/");
        const queryParameters = [finalData?.FilterKey && `${finalData.FilterVal}`, finalData?.FilterKey1 && `${finalData.FilterVal1}`, finalData?.FilterKey2 && `${finalData.FilterVal2}`].join(",");
        const otherparamUrl = Object.entries({
            b: finalData?.FilterKey,
            g: finalData?.FilterKey1,
            c: finalData?.FilterKey2,
        })
            .filter(([key, value]) => value !== undefined)
            .map(([key, value]) => value)
            .filter(Boolean)
            .join(",");
        let menuEncoded = `${queryParameters}/${otherparamUrl}`;
        const url = `/p/${finalData?.menuname}/${queryParameters1}/?M=${btoa(menuEncoded)}`;
        push(url);
    };

    if (isError || CollectionData.length === 0) {
        return null;
    }

    return (
        <>
            <Headers title="Most Loved Collections" onViewMore={() => push(`/collection?utf=home`)} />
            <Box
                sx={{
                    display: "flex",
                    overflowX: "auto",
                    gap: 1.5,
                    pb: 2,
                    "&::-webkit-scrollbar": { display: "none" },
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                    px: 1.5,
                }}
            >
                {CollectionData.map((item) => (
                  <Box
                      key={item?.recordId || item?.masterId || item?.name}
                      onClick={() => handleNavigate(item?.name)}
                      sx={{
                          minWidth: { xs: "244px", sm: "320px" },
                          maxWidth: { xs: "292px", sm: "320px" },
                          height: { xs: "296px", sm: "420px" },
                          flexShrink: 0,
                          scrollSnapAlign: "start",

                          position: "relative",
                          borderRadius: "12px",
                          overflow: "hidden",
                          boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.08)",
                          cursor: "pointer",
                          transition: "transform 0.3s ease, box-shadow 0.3s ease",
                          backgroundImage: `url(${item?.imageUrl ? encodeURI(item.imageUrl) : "/fallback.jpg"})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                      }}
                  ></Box>
                ))}
            </Box>
        </>
    );
}
export default Collection;