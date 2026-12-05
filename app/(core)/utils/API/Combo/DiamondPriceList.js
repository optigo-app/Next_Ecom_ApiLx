import { CommonAPI } from "../CommonAPI/CommonAPI";

export const DiamondPriceList = ({ frontEndRegNo, priceListName, appUserId }) =>
  CommonAPI({
    con: JSON.stringify({ id: "", mode: "getDiamondPriceList", appuserid: appUserId }),
    f: "Master (DiamondPriceListSize)",
    p: JSON.stringify({
      FrontEnd_RegNo: String(frontEndRegNo),
      Customerdiamondpricelistname: priceListName,
    }),
  });
