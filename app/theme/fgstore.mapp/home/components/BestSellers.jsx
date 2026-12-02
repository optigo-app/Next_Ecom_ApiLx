"use client";
import React from "react";
import HomeProductSection from "./composable/HomeProductSection";

export default function BestSellers({ storeinit, initialData }) {
  return (
    <HomeProductSection
      title="Best Sellers"
      subtitle="Most loved, for you"
      variant="panel"
      endpoint="/api/sqlite/home/bestseller"
      viewMoreUrl={`/p/BestSeller/?B=${btoa("BestSeller")}`}
      scrollKey="scrollToProduct2"
      storeinit={storeinit}
      initialData={initialData}
    />
  );
}
