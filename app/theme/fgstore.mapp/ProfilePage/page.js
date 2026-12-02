"use client";
import React from "react";
import { Box, Typography, Avatar } from "@mui/material";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

// Importing Icons
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import CardGiftcardOutlinedIcon from "@mui/icons-material/CardGiftcardOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import InfoIcon from "@mui/icons-material/Info";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import PolicyOutlinedIcon from "@mui/icons-material/PolicyOutlined";
import CopyrightOutlinedIcon from "@mui/icons-material/CopyrightOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import LocalPostOfficeOutlinedIcon from "@mui/icons-material/LocalPostOfficeOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import { useStore } from "@/app/(core)/contexts/StoreProvider";
import { useAuth } from "@/app/(core)/contexts/AuthProvider";
import LogOutModal from "@/app/components/ui/LogOut";
import BespokeTabScreen from "./staticTabs/Bespoke/Bespoke";
import AppointmentTabScreen from "./staticTabs/Appointment/Appointment";
import StaticPage from "./StaticPage";
import Newsletter from "./staticTabs/Newsletter/Newsletter";
import AboutUs from "./staticTabs/AboutUs/AboutUs";
import ContactUs from "./staticTabs/ContactUs/ContactUs";
import DeleteAccountTabScreen from "./staticTabs/DeleteAccount/DeleteAccount";
import { logoutUser } from "@/app/(core)/utils/authLogout";

// -----------------------------------------------------------------
// Drawer keys (used in ?drawer=<KEY> URL query param)
// -----------------------------------------------------------------
const DRAWER = {
  LOGOUT: "logout",
  BESPOKE: "bespoke",
  APPOINTMENT: "appointment",
  NEWSLETTER: "newsletter",
  ABOUT_US: "about-us",
  CONTACT_US: "contact-us",
  FEEDBACK: "Feedback",
  PRIVACY: "Privacy Policy",
  COPYRIGHT: "Copyright",
  SUPPORT: "Support",
  TERMS: "Terms & Conditions",
  DELETE_ACCOUNT: "delete-account",
  // Sub-drawers
  BESPOKE_INQUIRY: "bespoke-inquiry",
  APPOINTMENT_INQUIRY: "appointment-inquiry",
};

const ProfilePage = () => {
  const { loginUserDetail, islogin, setislogin, setLoginUserDetail, storeInit } = useStore();
  const { isRestoring, authError, retryAuth, loginUrl, nativeLogin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Current open drawer is read straight from the URL
  const activeDrawer = searchParams.get("drawer");

  // -----------------------------------------------------------------
  // Helpers: open a drawer by pushing ?drawer=<key> into history
  //          close by going back (back button pops the entry)
  // -----------------------------------------------------------------
  const openDrawer = (key) => {
    // Build a new URL preserving existing params
    const params = new URLSearchParams(searchParams.toString());
    params.set("drawer", key);
    router.push(`${pathname}?${params.toString()}`);
  };

  const closeDrawer = () => {
    router.back();
  };



  const HandleLogout = () => {
    logoutUser({ redirectUrl: "/", setislogin, setLoginUserDetail, storeInit });
  };

  const isUserAvailable = islogin === true && Boolean(loginUserDetail?.id || loginUserDetail?.userid);
  const restoringAccount = !isUserAvailable && isRestoring;
  const userName = isUserAvailable && loginUserDetail?.firstname
    ? [loginUserDetail.firstname, loginUserDetail.lastname].filter(Boolean).join(" ")
    : null;

  const staticPageDrawers = [DRAWER.FEEDBACK, DRAWER.PRIVACY, DRAWER.COPYRIGHT, DRAWER.SUPPORT, DRAWER.TERMS];
  const isStaticOpen = staticPageDrawers.includes(activeDrawer) ? activeDrawer : null;

  return (
    <>
      {/* --- URL-synced drawers --- */}
      {/* Static info pages — no form state, always-mounted is fine */}
      <StaticPage
        open={isStaticOpen}
        onClose={closeDrawer}
        title={isStaticOpen}
      />

      <LogOutModal
        open={activeDrawer === DRAWER.LOGOUT}
        onClose={closeDrawer}
        onConfirm={HandleLogout}
      />

      {/* Form drawers — always mounted so MUI Drawer slide animation works.
          Each child resets its form state internally when open → false. */}
      <BespokeTabScreen
        open={activeDrawer === DRAWER.BESPOKE || activeDrawer === DRAWER.BESPOKE_INQUIRY}
        onClose={closeDrawer}
        activeDrawer={activeDrawer}
        openDrawer={openDrawer}
      />

      <AppointmentTabScreen
        open={activeDrawer === DRAWER.APPOINTMENT || activeDrawer === DRAWER.APPOINTMENT_INQUIRY}
        onClose={closeDrawer}
        activeDrawer={activeDrawer}
        openDrawer={openDrawer}
      />

      <Newsletter
        open={activeDrawer === DRAWER.NEWSLETTER}
        onClose={closeDrawer}
      />

      <AboutUs
        open={activeDrawer === DRAWER.ABOUT_US}
        onClose={closeDrawer}
      />

      <ContactUs
        open={activeDrawer === DRAWER.CONTACT_US}
        onClose={closeDrawer}
      />

      <DeleteAccountTabScreen
        open={activeDrawer === DRAWER.DELETE_ACCOUNT}
        onClose={closeDrawer}
        onConfirm={HandleLogout}
      />

      {/* --- Page Body --- */}
      <Box sx={{ minHeight: "100dvh", backgroundColor: "#faf5f8", pb: "calc(100px + env(safe-area-inset-bottom))" }}>
        {/* Header */}
        <Box
          sx={{
            background: "linear-gradient(160deg, var(--catalog-accent, #78266b) 0%, var(--catalog-accent-deep, #59194f) 100%)",
            borderRadius: "0 0 28px 28px",
            color: "white",
            px: 2.5,
            pt: 3.5,
            pb: 3,
            display: "flex",
            alignItems: "center",
            gap: 1.75,
          }}
        >
          <Avatar
            sx={{ width: 52, height: 52, bgcolor: "rgba(255,255,255,0.18)", border: "2px solid rgba(255,255,255,0.5)", fontWeight: 700, fontSize: 18 }}
          >
            {isUserAvailable ? (userName || "U").trim().charAt(0).toUpperCase() : ""}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 10, letterSpacing: 2, fontWeight: 700, opacity: 0.85, textTransform: "uppercase" }}>
              {isUserAvailable ? "Welcome back" : "My Account"}
            </Typography>
            <Typography sx={{ fontFamily: "Georgia, serif", fontSize: 20, lineHeight: 1.2, mt: 0.4 }} noWrap>
              {isUserAvailable ? (userName ? `Hey, ${userName}!` : "Welcome back!") : restoringAccount ? "Restoring your account…" : authError ? "We couldn’t restore your account." : "Log in to get exclusive offers"}
            </Typography>
          </Box>
          {!isUserAvailable && !restoringAccount && (
            <Box
              component={authError ? "button" : nativeLogin ? "a" : Link}
              href={authError ? undefined : loginUrl("/profile")}
              type={authError ? "button" : undefined}
              onClick={authError ? retryAuth : undefined}
              sx={{ flexShrink: 0, bgcolor: "#fff", color: "var(--catalog-accent-deep,#59194f)", px: 2.5, py: 1, borderRadius: "999px", border: 0, cursor: "pointer", fontSize: 12.5, fontWeight: 700, textDecoration: "none" }}
            >
              {authError ? "Try again" : "Log In"}
            </Box>
          )}
        </Box>

        {/* Quick-access cards */}
        {isUserAvailable && (
          <Box sx={{ display: "flex", gap: 1.25, px: 2, mt: -2.25, position: "relative", zIndex: 1 }}>
            {[
              { label: "Orders", icon: <Inventory2OutlinedIcon sx={{ fontSize: 20 }} />, href: `/account?id=${btoa("1")}` },
              { label: "Wishlist", icon: <FavoriteBorderOutlinedIcon sx={{ fontSize: 20 }} />, href: "/myWishList" },
              { label: "Cart", icon: <CardGiftcardOutlinedIcon sx={{ fontSize: 20 }} />, href: "/cartPage" },
            ].map((it) => (
              <Box
                key={it.label}
                component={Link}
                href={it.href}
                sx={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 0.75,
                  py: 1.5,
                  bgcolor: "#fff",
                  borderRadius: "14px",
                  boxShadow: "0 6px 18px rgba(89,25,79,0.10)",
                  textDecoration: "none",
                  color: "var(--catalog-ink, #2b1727)",
                  fontSize: 11.5,
                  fontWeight: 700,
                }}
              >
                <Box sx={{ color: "var(--catalog-accent, #78266b)" }}>{it.icon}</Box>
                {it.label}
              </Box>
            ))}
          </Box>
        )}

        {(() => {
          const accountRows = [
            { label: "Account Settings", icon: <PersonOutlineOutlinedIcon sx={{ fontSize: 19 }} />, href: `/account?id=${btoa("0")}` },
            { label: "Saved Addresses", icon: <LocationOnOutlinedIcon sx={{ fontSize: 19 }} />, href: `/account?id=${btoa("2")}` },
          ];
          const moreRows = [
            { label: "About Us", icon: <InfoIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.ABOUT_US },
            { label: "Contact Us", icon: <MailOutlineIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.CONTACT_US },
            { label: "Feedback & Information", icon: <ChatBubbleOutlineIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.FEEDBACK },
            { label: "Privacy Policy", icon: <PolicyOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.PRIVACY },
            { label: "Copyright", icon: <CopyrightOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.COPYRIGHT },
            { label: "Terms & Conditions", icon: <DescriptionOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.TERMS },
            { label: "Bespoke Jewellery", icon: <AutoAwesomeOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.BESPOKE },
            { label: "Book an Appointment", icon: <EventAvailableOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.APPOINTMENT },
            { label: "Newsletter", icon: <LocalPostOfficeOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.NEWSLETTER },
            { label: "Support", icon: <SupportAgentOutlinedIcon sx={{ fontSize: 19 }} />, drawer: DRAWER.SUPPORT },
          ];
          const Group = ({ rows, mt = 1.5 }) => (
            <Box sx={{ mx: 2, mt, bgcolor: "#fff", borderRadius: "16px", overflow: "hidden", boxShadow: "0 2px 10px rgba(89,25,79,0.05)" }}>
              {rows.map((r, i2) => (
                <Box
                  key={r.label}
                  component={r.href ? Link : "div"}
                  href={r.href}
                  onClick={r.drawer ? () => openDrawer(r.drawer) : undefined}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 1.75,
                    py: 1.5,
                    cursor: "pointer",
                    textDecoration: "none",
                    color: "var(--catalog-ink, #2b1727)",
                    borderTop: i2 === 0 ? 0 : "1px solid #f4eaf2",
                    "&:active": { bgcolor: "#faf3f8" },
                  }}
                >
                  <Box sx={{ width: 34, height: 34, borderRadius: "10px", bgcolor: "var(--catalog-pale, #f6eef8)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--catalog-accent, #78266b)", flexShrink: 0 }}>
                    {r.icon}
                  </Box>
                  <Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{r.label}</Typography>
                  <ChevronRightIcon sx={{ fontSize: 20, color: "#c9b3c7" }} />
                </Box>
              ))}
            </Box>
          );
          return (
            <>
              {isUserAvailable && <Group rows={accountRows} />}
              <Group rows={moreRows} />
              {isUserAvailable && (
                <Box sx={{ mx: 2, mt: 1.5, bgcolor: "#fff", borderRadius: "16px", overflow: "hidden", boxShadow: "0 2px 10px rgba(89,25,79,0.05)" }}>
                  <Box
                    onClick={() => openDrawer(DRAWER.DELETE_ACCOUNT)}
                    sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1.75, py: 1.5, cursor: "pointer", color: "#b03232", "&:active": { bgcolor: "#faf3f8" } }}
                  >
                    <Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>Delete Account</Typography>
                    <ChevronRightIcon sx={{ fontSize: 20, color: "#d8a9a9" }} />
                  </Box>
                  <Box
                    onClick={() => openDrawer(DRAWER.LOGOUT)}
                    sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1.75, py: 1.5, cursor: "pointer", borderTop: "1px solid #f4eaf2", color: "#b03232", "&:active": { bgcolor: "#faf3f8" } }}
                  >
                    <Box sx={{ width: 34, height: 34, borderRadius: "10px", bgcolor: "#faeaea", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <PowerSettingsNewIcon sx={{ fontSize: 19 }} />
                    </Box>
                    <Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 700 }}>Logout</Typography>
                  </Box>
                </Box>
              )}
            </>
          );
        })()}
      </Box>
    </>
  );
};

export default ProfilePage;
