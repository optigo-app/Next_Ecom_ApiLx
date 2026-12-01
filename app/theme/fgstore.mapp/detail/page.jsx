import { getStoreInit } from "@/app/(core)/utils/GlobalFunctions/GlobalFunctions";
import ProductDetail from "./_detComponents/MobileProductDetail";
import MobileNavbar from "./_detComponents/NavigationBar";

const ProductList = async ({ params, searchParams }) => {
    const storeinit = await getStoreInit();

    return (
        <>
            <MobileNavbar />
            <ProductDetail params={params} searchParams={searchParams} storeinit={storeinit} />
        </>
    );
};

export default ProductList;
