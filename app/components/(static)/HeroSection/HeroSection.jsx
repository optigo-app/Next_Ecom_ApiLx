
import { Typography } from "@mui/material";
import { BELUX_JEWEL } from "@/app/(core)/constants/ElveeFlag";
import { getWebContentManagement } from "@/app/(core)/hooks/webContentManagement/webContentManagement.server";
import { getStoreInit } from "@/app/(core)/utils/GlobalFunctions/GlobalFunctions";
import HomepageSlider from "./HomepageSlider";

 async function TopSection() {
  try {
    if (!BELUX_JEWEL) return null;

    const { getBannersByType, isError, error } =
      await getWebContentManagement();

    if (isError) {
      console.error("[TopSection] Error loading banners:", error);
      return null;
    }

    const storeData = await getStoreInit();

    const apiBase = String(storeData?.ApiUrl || "").replace(/\/+$/, "");

    const fileBase =
      apiBase && storeData?.ukey
        ? `${apiBase}/files/${encodeURIComponent(String(storeData.ukey))}/`
        : "";

    const sliderBanners = (getBannersByType?.("HomeMainBanner") || [])
      .filter((b) => b?.IsActive)
      .sort((a, b) => (a.SortOrder ?? 0) - (b.SortOrder ?? 0));

    console.log("[TopSection] sliderBanners:", sliderBanners);

    if (!sliderBanners.length) return null;

    return (
      <>
        <Typography
          component="h1"
          sx={{
            position: "absolute",
            width: "1px",
            height: "1px",
            padding: 0,
            margin: "-1px",
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
          }}
        >
          Exclusive Handcrafted Fine Jewelry Collections
        </Typography>

        <HomepageSlider banners={sliderBanners} url={fileBase} />
      </>
    );
  } catch (error) {
    console.error("[TopSection] Rendering error:", error);
    return null;
  }
}

export default TopSection;