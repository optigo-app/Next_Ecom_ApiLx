import { getSession, getSessionAsync } from "../../FetchSessionData";
import { CommonAPI } from "../CommonAPI/CommonAPI";

export const GetSolitaireMaster = async (finalID) => {
    let response;
    try {
        const storeInit = typeof window !== "undefined" && window.__STORE_INIT__ ? window.__STORE_INIT__ : getSession("storeInit");
        const loginUserDetail = getSession("loginUserDetail") || "0";
        const islogin = getSession("LoginUser") ?? false;
        const customerEmail = (storeInit?.IsB2BWebsite == 0 && islogin == false) || islogin == null ? finalID : (loginUserDetail?.userid ?? "");
        const body = {
            con: `{\"id\":\"\",\"mode\":\"GetSolitaireWT\",\"appuserid\":\"${customerEmail ?? ""}\"}`,
            "f": "GetSolitaireWT",
            p: "",
        };

        response = await CommonAPI(body);
    } catch (error) {
        console.error("Error:", error);
    }
    return response;
};
