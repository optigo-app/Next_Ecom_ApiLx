"use client";

import { useEffect } from "react";
import useSWR from "swr";
import { THEME_TOKEN_NAMES } from "./themeTokens.js";

async function fetchTokens(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not refresh storefront theme tokens");
  return response.json();
}

export default function ThemeTokenRefresh() {
  const { data: tokens } = useSWR("/api/theme-tokens", fetchTokens, {
    refreshInterval: 10_000,
  });

  useEffect(() => {
    if (!tokens) return;

    const { style } = document.documentElement;
    for (const name of THEME_TOKEN_NAMES) {
      const current = style.getPropertyValue(name);
      const next = tokens[name] ?? "";
      if (next === current) continue;

      if (next) style.setProperty(name, next);
      else style.removeProperty(name);
    }
  }, [tokens]);

  return null;
}
