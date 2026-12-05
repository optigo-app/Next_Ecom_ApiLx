import { NextResponse } from "next/server";
import { getThemeTokens } from "@/app/(core)/theme/getThemeTokens.server";

export const dynamic = "force-dynamic";

export async function GET() {
  const tokens = await getThemeTokens();

  return NextResponse.json(tokens, {
    status: tokens === null ? 503 : 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
