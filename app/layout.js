import "./globals.css";
import "./(core)/assets/storefront-fonts.css";
import { activeBrand } from "@/app/env";
import { generatePageMetadata } from "@/app/(core)/utils/HeadMeta";
import { MasterProvider } from "@/app/(core)/contexts/MasterProvider";
import {
  getCompanyInfoData,
  getMyAccountFlags,
  getStoreInit,
  GetInitialAuthState,
  GetVistitorId,
} from "./(core)/utils/GlobalFunctions/GlobalFunctions";
import { getActiveTheme } from "./(core)/lib/getActiveTheme";
import { StoreProvider } from "./(core)/contexts/StoreProvider";
import { themeMap } from "./(core)/utils/ThemeMap";
import { AuthProvider } from "./(core)/contexts/AuthProvider";
import { EmotionRegistry } from "./(core)/contexts/EmotionRegistry";
import { BroadcasterProvider } from "@/app/(core)/contexts/BoardCastContext";
import { isOmJiyansh, ActiveMeta, getSiteDetails } from "./(core)/seo";
import { resolveLayout } from "./(core)/utils/ThemeRouteResolver";
import { getWebContentManagement } from "@/app/(core)/hooks/webContentManagement/webContentManagement.server";
import ClientErrorTracker from "@/app/(core)/utils/errorTracker/ClientErrorTracker.jsx";
import { getThemeTokens } from "./(core)/theme/getThemeTokens.server";
import ThemeTokenRefresh from "./(core)/theme/ThemeTokenRefresh";

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata() {
  const storeInit = await getStoreInit();
  const { siteName, siteUrl } = await getSiteDetails(storeInit);
  const { branding: content, seo: metaData } = await getWebContentManagement();


  console.log("TCL: generateMetadata -> content", content)

  return generatePageMetadata(
    {
      metadataBase: new URL(siteUrl),
      title: (content?.identity?.brandName && content?.identity?.brandTagline)
      ? `${content.identity.brandName} | ${content.identity.brandTagline}`
      :  `${content.identity.brandName} ${content.identity.brandTagline && "|"} ${content.identity.brandTagline}` ,
      description: ActiveMeta?.metaData?.description,
      keywords: ActiveMeta?.metaData?.keywords,
      ogImage: ActiveMeta?.metaData?.ogImage || storeInit?.ogImage,
      ufcc: storeInit?.ufcc,
      websiteName: storeInit?.BrowserTitle,
      siteName: siteName,
      siteUrl: siteUrl,
      icons: {
        icon: content?.logo?.faviconUrl || ActiveMeta.ico,
        shortcut: content?.logo?.faviconUrl || ActiveMeta.ico,
        apple: content?.logo?.faviconUrl || ActiveMeta.ico,
      },
    },
    isOmJiyansh,
    metaData,
  );
}

export default async function RootLayout({ children }) {
  const [theme, themeTokens] = await Promise.all([getActiveTheme(), getThemeTokens()]);
  const themeData = themeMap[theme];
  const Layout = await resolveLayout(themeData?.page);
  const companyInfo = await getCompanyInfoData();
  const storeInit = await getStoreInit();
  const myAccountFlags = await getMyAccountFlags();
  const VistitorId = await GetVistitorId();
  const initialAuth = await GetInitialAuthState();

  const { siteName, siteUrl } = await getSiteDetails(storeInit);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: siteUrl,
  };


  return (
    <html lang="en" data-brand={activeBrand} data-storefront-theme={themeData?.page} style={themeTokens ?? undefined}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <EmotionRegistry>
        <body>
          <ThemeTokenRefresh />
          <ClientErrorTracker />
          <StoreProvider
            storeInit={storeInit}
            initialIsLoggedIn={initialAuth.isLoggedIn}
            initialLoginUserDetail={initialAuth.loginUserDetail}
          >
            <MasterProvider
              getCompanyInfoData={companyInfo}
              getStoreInit={storeInit}
              getMyAccountFlags={myAccountFlags}
              theme={themeData?.page}
            >
              <BroadcasterProvider>
                <AuthProvider theme={themeData?.page} storeInit={storeInit}>
                  <Layout>{children}</Layout>
                  {/* <JewelrySnackbar /> */}
                </AuthProvider>
              </BroadcasterProvider>
            </MasterProvider>
          </StoreProvider>
        </body>
      </EmotionRegistry>
    </html>
  );
}
