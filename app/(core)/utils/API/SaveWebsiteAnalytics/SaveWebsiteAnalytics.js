import { getSession } from "../../FetchSessionData";
import { CommonAPI } from "../CommonAPI/CommonAPI";

export const SaveWebsiteAnalytics = async (visitorId, autocode, designno) => {
  let response;
  try {
    const storeInit = (typeof window !== 'undefined' && window.__STORE_INIT__) ? window.__STORE_INIT__ : getSession('storeInit');

    const email = getSession("registerEmail") ?? "";
    const islogin = getSession("LoginUser");
    const loginUserDetail = getSession("loginUserDetail");
    const customerId = islogin
      ? loginUserDetail?.id
      : Number(storeInit?.IsB2BWebsite) === 0 ? visitorId : storeInit?.Customerid;

    const body = {
      con: JSON.stringify({ id: "", mode: "SaveWebsiteAnalytics", appuserid: email }),
      f: "onload (GETMENU SETUP)",
      p: JSON.stringify({
        FrontEnd_RegNo: String(storeInit?.FrontEnd_RegNo ?? 0),
        autocode: String(autocode ?? ""),
        designno: String(designno ?? ""),
        Customerid: customerId ?? 0,
      }),
    };
    response = await CommonAPI(body);
  } catch (error) {
    console.error("Error:", error);
  }

  return response;
};

