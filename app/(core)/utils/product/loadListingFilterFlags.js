import { getTenantDb } from "@/db/tenantManager";
import { getListingFilterFlags } from "@/db/procedures/getStoreInit";
import { getDomainInfo } from "../getDomainInfo";

export async function loadListingFilterFlags() {
  const { hostname } = await getDomainInfo();
  return getListingFilterFlags(getTenantDb(hostname));
}
