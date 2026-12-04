import { getStoreInit } from "@/app/(core)/utils/GlobalFunctions/GlobalFunctions";
import { loadListingFilterFlags } from "@/app/(core)/utils/product/loadListingFilterFlags";
import Product from "./ProductList/ProductList";

const ProductList = async ({ params, searchParams, initialData, initialFilterData }) => {
  const [storeinit, listingFilterFlags] = await Promise.all([
    getStoreInit(),
    loadListingFilterFlags().catch(() => []),
  ]);
  return (
    <>
      <Product
        storeinit={storeinit}
        searchParams={searchParams}
        params={params}
        initialData={initialData}
        initialFilterData={initialFilterData}
        listingFilterFlags={listingFilterFlags}
      />
    </>
  );
};

export default ProductList;
