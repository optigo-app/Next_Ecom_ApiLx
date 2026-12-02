"use client";
import React from "react";
import HomeProductSection from "./composable/HomeProductSection";

export default function NewArrival({ storeinit, initialData }) {
  return (
    <HomeProductSection
      title="New Arrivals"
      variant="showcase"
      endpoint="/api/sqlite/home/newarrival"
      viewMoreUrl={`/p/NewArrival/?N=${btoa("NewArrival")}`}
      scrollKey="scrollToProduct1"
      storeinit={storeinit}
      initialData={initialData}
    />
  );
}
