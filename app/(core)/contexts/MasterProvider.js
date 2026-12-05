"use client";

import React, { useEffect, createContext, useState, useContext, useMemo } from "react";
import { CurrencyComboAPI } from "@/app/(core)/utils/API/Combo/CurrencyComboAPI";
import { MetalColorCombo } from "@/app/(core)/utils/API/Combo/MetalColorCombo";
import { ColorStoneQualityColorComboAPI } from "@/app/(core)/utils/API/Combo/ColorStoneQualityColorComboAPI";
import { DiamondQualityColorComboAPI } from "@/app/(core)/utils/API/Combo/DiamondQualityColorComboAPI";
import { DiamondPriceList } from "@/app/(core)/utils/API/Combo/DiamondPriceList";
import { CountryCodeListApi } from "@/app/(core)/utils/API/Auth/CountryCodeListApi";
import { RegisterMasterApi } from "@/app/(core)/utils/API/Auth/RegisterMasterApi";
import { MetalTypeComboAPI } from "@/app/(core)/utils/API/Combo/MetalTypeComboAPI";
import { fetchPayMaster } from "@/app/(core)/utils/API/OrderFlow/Paymaster";
import { GetSolitaireMaster } from "@/app/(core)/utils/API/Combo/SolitaireMaster";
import Cookies from "js-cookie";

import { getSession, removeSession, setSession } from "../utils/FetchSessionData";
import { getPricingPolicyParams } from "../utils/product/pricingPolicy";
import { groupDiamondPriceList } from "../utils/product/diamondPriceList";
import { useStore } from "./StoreProvider";
import { CURRENCY_CHANGE_EVENT } from "../utils/Glob_Functions/Currency";
// import { GetCacheList } from "../utils/API/Cache/CacheApi";
// import { fetchStoreInitData } from "../utils/fetchStoreInit";

import { getOrCreateVisitorId } from "../utils/VisitorId";

const masterContext = createContext({
  cacheList: null,
  setCacheList: () => { },
  isMasterReady: false,
  clearAllCacheData: () => { },
});
const emptyDiamondPriceGroups = [];

export const MasterProvider = ({
  children,
  getCompanyInfoData,
  getStoreInit,
  getMyAccountFlags,
  theme,
}) => {
  if (typeof window !== "undefined") {
    window.__STORE_INIT__ = getStoreInit;
    window.__LOGIN_USER__ =
      window.__LOGIN_USER__ ?? getSession("LoginUser") ?? false;
    window.__LOGIN_USER_DETAIL__ =
      window.__LOGIN_USER_DETAIL__ ?? getSession("loginUserDetail") ?? null;
  }
  const [cacheList, setCacheList] = useState(null);
  const [isMasterReady, setIsMasterReady] = useState(false);
  const [loadedDiamondPrices, setLoadedDiamondPrices] = useState(null);
  const { islogin, loginUserDetail } = useStore();
  const activeUser = islogin ? loginUserDetail : null;
  const accountId = activeUser?.id ?? null;
  const appUserId = activeUser?.userid || activeUser?.email || "";
  const { FrontEnd_RegNo: frontEndRegNo, Customerdiamondpricelistname, diamondpricelistname } =
    getPricingPolicyParams({ storeinit: getStoreInit ?? {}, loginUserDetail: activeUser ?? {}, islogin });
  const priceListName = Customerdiamondpricelistname || diamondpricelistname;
  const diamondPriceKey = JSON.stringify([frontEndRegNo, islogin, accountId, appUserId, priceListName]);
  const diamondPriceGroups = loadedDiamondPrices?.key === diamondPriceKey
    ? loadedDiamondPrices.groups
    : emptyDiamondPriceGroups;

  useEffect(() => {
    removeSession("diamondPriceList");
    if (!frontEndRegNo) return;

    let active = true;
    DiamondPriceList({ frontEndRegNo, priceListName, appUserId })
      .then((response) => {
        const rows = response?.Data?.rd;
        if (active && !response?.transportError && Array.isArray(rows) && rows[0]?.stat != 0) {
          setSession("diamondPriceList", rows);
          setLoadedDiamondPrices({ key: diamondPriceKey, groups: groupDiamondPriceList(rows) });
        }
      })
      .catch((error) => {
        if (active) console.error("Error fetching diamond price list:", error);
      });

    return () => {
      active = false;
    };
  }, [appUserId, diamondPriceKey, frontEndRegNo, priceListName]);

  const fetchVisitorId = async () => {
    const storeInitData = getStoreInit;
    const CompanyinfoData = getCompanyInfoData;
    const rawHint = CompanyinfoData?.VisitorId || storeInitData?.VisitorId;
    getOrCreateVisitorId(rawHint);

    if (storeInitData) {
      callAllApi();
    }
  };

  useEffect(() => {
    if (getStoreInit) {
      setSession("storeInit", getStoreInit);
      setSession("myAccountFlags", getMyAccountFlags);
      if (getCompanyInfoData && Object.keys(getCompanyInfoData).length > 0) {
        setSession("CompanyInfoData", getCompanyInfoData);
      }
      fetchVisitorId();
    }
  }, [getStoreInit, getMyAccountFlags, getCompanyInfoData]);

  // Paymaster fetch — fetches and caches payment master in session storage
  useEffect(() => {
    const fetchData = async () => {
      try {
        const storedPayMaster = getSession("payMaster");
        if (!storedPayMaster) {
          const payMaster = await fetchPayMaster();
          const res = payMaster?.Data?.rd;
          if (
            res?.[0]?.stat != 0 &&
            res?.[0]?.stat_msg != "Sorry for invonvenient"
          ) {
            setSession("payMaster", res);
          } else {
            console.log(
              "%c❌ ERROR: Payment Master API returned nothing! \n%cSorry for inconvenience — please contact your administrator.",
              "color: white; background: red; font-size: 18px; font-weight: bold; padding: 8px; border-radius: 4px;",
              "color: red; font-size: 16px; font-weight: bold;",
            );
          }
        }
      } catch (error) {
        console.error("Error fetching or retrieving payMaster:", error);
      }
    };

    const timer = setTimeout(fetchData, 100);
    return () => clearTimeout(timer);
  }, []);

  const callAllApi = async () => {
    const storeInit = getStoreInit || window.__STORE_INIT__;
    const loginUserDetail = getSession("loginUserDetail");
    const LoginUser = getSession("LoginUser");
    const visiterID = Cookies.get("visiterId");

    if (typeof window !== "undefined") {
      if (!window.__LOGIN_USER_DETAIL__ && loginUserDetail)
        window.__LOGIN_USER_DETAIL__ = loginUserDetail;
      if (
        typeof window.__LOGIN_USER__ === "undefined" &&
        typeof LoginUser !== "undefined"
      )
        window.__LOGIN_USER__ = LoginUser;
    }

    const finalID =
      storeInit?.IsB2BWebsite === 0
        ? LoginUser === false
          ? visiterID
          : loginUserDetail?.id || "0"
        : loginUserDetail?.id || "0";

    try {
      // Fetch all master combo APIs concurrently
      const [mt, dia, sm, mc, cs, curr, country, b2bMaster] = await Promise.all([
        MetalTypeComboAPI(finalID),
        DiamondQualityColorComboAPI(finalID),
        GetSolitaireMaster(finalID),
        MetalColorCombo(finalID),
        ColorStoneQualityColorComboAPI(finalID),
        CurrencyComboAPI(finalID),
        CountryCodeListApi(finalID),
        RegisterMasterApi(finalID),
      ]);

      // Store the fresh combo data in session storage
      if (mt?.Data?.rd) setSession("metalTypeCombo", mt.Data.rd);
      if (dia?.Data?.rd) setSession("diamondQualityColorCombo", dia.Data.rd);
      if (mc?.Data?.rd) setSession("MetalColorCombo", mc.Data.rd);
      if (cs?.Data?.rd) setSession("ColorStoneQualityColorCombo", cs.Data.rd);
      if (sm?.Data?.rd) setSession("SolitaireMaster", sm.Data.rd);
      if (curr?.Data?.rd) {
        setSession("CurrencyCombo", curr.Data.rd);
        // sessionStorage writes don't fire "storage" in this tab — notify
        // useCurrency subscribers so the header chip resolves the
        // IsDefault currency (e.g. INR flag) without a user click.
        window.dispatchEvent(new CustomEvent(CURRENCY_CHANGE_EVENT));
      }
      if (country?.Data?.rd) setSession("CountryCodeListApi", country.Data.rd);
      if (b2bMaster?.Data?.rd) setSession("B2BRegisterMasterApi", b2bMaster.Data.rd);

      console.log("All combo APIs completed and cache updated");
      setIsMasterReady(true);
    } catch (error) {
      console.error("Error in API calls:", error);
      setIsMasterReady(true); // Still set to ready to avoid blocking UI forever
    }
  };

  const clearAllCacheData = () => {
    if (typeof window !== "undefined") {
      sessionStorage.clear();
      // Remove specific B2B cookies
      Cookies.remove("userLoginCookie");
      Cookies.remove("LoginUser");
      window.__LOGIN_USER__ = false;
      window.__LOGIN_USER_DETAIL__ = null;
    }
    setCacheList(null);
    setIsMasterReady(false);
    setLoadedDiamondPrices(null);
  };

  const value = useMemo(() => ({
    cacheList,
    setCacheList,
    isMasterReady,
    diamondPriceGroups,
    clearAllCacheData,
  }), [cacheList, isMasterReady, diamondPriceGroups, clearAllCacheData]);


  return (
    <masterContext.Provider value={value}>{children}</masterContext.Provider>
  );
};

export const useMaster = () => {
  const context = useContext(masterContext);
  if (!context) {
    throw new Error("useMaster must be used within MasterProvider");
  }
  return context;
};
