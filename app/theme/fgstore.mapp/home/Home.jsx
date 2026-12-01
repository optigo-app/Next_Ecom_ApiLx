import { Box } from "@mui/material";
import Searchbar from "./components/Searchbar";
import ProductTypeBar from "./components/ProductTypeBar";
import PromotionCarousel from "./components/PromotionCarousel";
import Categories from "./components/Categories";
import GiftBlock from "./components/GiftBlock";
import AlbumSection from "./components/Album";
import NewArrival from "./components/NewArrivals";
import Collection from "./components/Collection";
import BestSellers from "./components/BestSellers";
import Trendings from "./components/Trendings";
import ShowCaseBlock from "./components/ShowCaseBlock";
import OrderBlock from "./CustomOrder/OrderBlock";
import TokenWrapper from "./TokenWrapper";
import SocialMedia from "@/app/components/(static)/SocialMedia/SocialMedia";
import styles from "./SocialMedia.module.scss";
import { isStoreInitFlagEnabled } from "@/app/(core)/utils/storeFlags";

export default async function Home({
  storeinit,
  initialBestSellers = [],
  initialNewArrivals = [],
  initialTrending = [],
  initialCategories = [],
  webContentRes = {},
  showBestSeller = true,
  showNewArrival = true,
  showTrending = true,
}) {
  const { pageTemplates } = webContentRes;

  const socialMediaTemplates = (pageTemplates || []).filter(
    (t) => t?.PageKey === "social-media"
  );

  return (
    <>
      <TokenWrapper>
        <Box sx={{ paddingBottom: 15 }}>
          <Box sx={{ py: 1.2 }}>
            <Searchbar storeinit={storeinit} />
            <ProductTypeBar storeinit={storeinit} />
            <PromotionCarousel />
            <Categories initialWebContent={webContentRes?.raw} />
            <Collection storeinit={storeinit} initialWebContent={webContentRes?.raw} />
            {isStoreInitFlagEnabled(storeinit, "customOrder") && <OrderBlock />}
          </Box>
          {/* <AlbumSection /> */}
          {/* <GiftBlock storeinit={storeinit} /> */}
          {/* storeinit?.IsHomeAlbum === 0 && */}
          {showBestSeller && <BestSellers storeinit={storeinit} initialData={initialBestSellers} />}
          {/* storeinit?.IsHomeBestSeller === 0 && */}
          <ShowCaseBlock />
          {showTrending && <Trendings storeinit={storeinit} initialData={initialTrending} />}
          {/* storeinit?.IsHomeTrending === 0 && */}
          {/* <Collection storeinit={storeinit} /> */}
          {showNewArrival && <NewArrival storeinit={storeinit} initialData={initialNewArrivals} />}
          <div className={styles.socialMedia}>
            <SocialMedia templates={socialMediaTemplates} />
          </div>
          {/* storeinit?.IsHomeNewArrival === 0 && */}
        </Box>
      </TokenWrapper>
    </>
  );
}
