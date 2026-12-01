"use client";
import React from "react";
import HomeProductSection from "./composable/HomeProductSection";

export default function Trendings({ storeinit, initialData }) {
  return (
    <HomeProductSection
      title="Trending"
      endpoint="/api/sqlite/home/trending"
      viewMoreUrl={`/p/Trending/?T=${btoa("Trending")}`}
      scrollKey="scrollToProduct3"
      storeinit={storeinit}
      initialData={initialData}
    />
  );
}
