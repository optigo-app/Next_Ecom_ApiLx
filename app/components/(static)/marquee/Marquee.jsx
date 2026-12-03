
import { Typography } from "@mui/material";
import { BELUX_JEWEL } from "@/app/(core)/constants/ElveeFlag";
import { getWebContentManagement } from "@/app/(core)/hooks/webContentManagement/webContentManagement.server";
import {Page} from "./Page"

export default async function TopSection() {
  const { marquee, isError, error } = await getWebContentManagement();
 
  if (isError) {
    console.error("[TopSection] Error loading banners:", error);
  }

   
   console.log("TCL: TopSection -> marquee",marquee )

  if (BELUX_JEWEL) {
   
   console.log("TCL: TopSection -> marquee",marquee )
  if (marquee&&marquee?.visible) {
    return (
      <>
        <Page Marquee={marquee} />
      </>
    );
  }

}

return null;
}
