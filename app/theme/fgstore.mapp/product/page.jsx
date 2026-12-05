import { getStoreInit } from "@/app/(core)/utils/GlobalFunctions/GlobalFunctions";
import { loadListingFilterFlags } from "@/app/(core)/utils/product/loadListingFilterFlags";
import MobileProductListing from "./MobileView";

const ProductList = async ({ params, searchParams, storeinit: initialStoreInit, initialData, initialFilterData }) => {
  const [storeinit, listingFilterFlags] = await Promise.all([
    initialStoreInit || getStoreInit(),
    loadListingFilterFlags().catch(() => []),
  ]);
  return (
    <MobileProductListing
      key={JSON.stringify([params, searchParams])}
      params={params}
      searchParams={searchParams}
      storeinit={storeinit}
      initialData={initialData}
      initialFilterData={initialFilterData}
      listingFilterFlags={listingFilterFlags}
    />
  );
};

export default ProductList;
