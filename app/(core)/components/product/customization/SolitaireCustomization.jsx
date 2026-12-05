"use client";

import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import { useMaster } from "@/app/(core)/contexts/MasterProvider";
import { getSession } from "@/app/(core)/utils/FetchSessionData";
import { getSolitaireOptions } from "@/app/(core)/utils/product/solitaireCustomization";
import CustomizationOptions from "./CustomizationOptions";

export function useSolitaireOptions({ open, enabled, articleId, rd2, selection }) {
  const { isMasterReady, diamondPriceGroups } = useMaster();
  const [master, setMaster] = useState([]);
  useEffect(() => {
    if (open && Number(enabled) === 1) setMaster(getSession("SolitaireMaster"));
  }, [open, enabled, isMasterReady]);

  return open ? getSolitaireOptions({ enabled, articleId, rd2, master, diamondPriceGroups, selection }) : null;
}

export function useSolitaireDraft({ open, enabled, articleId, rd2, selection }) {
  const [draft, setDraft] = useState(null);
  useEffect(() => {
    if (!open) setDraft(null);
  }, [open]);

  const options = useSolitaireOptions({ open, enabled, articleId, rd2, selection: draft ?? selection });
  return { options, setDraft };
}

export default function SolitaireCustomization({ options, onChange, availability }) {
  if (!options) return null;
  const { originOptions, qualityOptions, weights, selection, usesPriceList } = options;
  const row = (title, field, values, columns, previewCount) => (
    <CustomizationOptions
      title={title}
      columns={columns}
      previewCount={previewCount}
      value={selection[field]}
      options={values.map((value) => ({ value, label: value }))}
      onChange={(value) => onChange({ ...selection, [field]: value })}
    />
  );

  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <CustomizationOptions
        title="Solitaire Origin"
        columns={2}
        value={usesPriceList ? selection.originId : selection.SolitaireOrigin}
        options={originOptions}
        onChange={(value) => {
          const origin = originOptions.find((option) => option.value === value);
          if (!origin) return;
          const quality = origin.qualities?.find((option) => option.value === selection.qualityValue) ??
            origin.qualities?.[0];
          onChange({
            ...selection,
            SolitaireOrigin: origin.label,
            ...(quality && {
              originId: origin.value,
              qualityValue: quality.value,
              SolitaireQuality: quality.Quality,
              SolitaireColor: quality.color,
            }),
          });
        }}
      />
      <CustomizationOptions
        title="Solitaire Quality"
        value={usesPriceList ? selection.qualityValue : selection.SolitaireQuality}
        options={qualityOptions.map((option) => ({ ...option, note: availability }))}
        onChange={(value) => {
          const selected = qualityOptions.find((option) => option.value === value);
          onChange({
            ...selection,
            qualityValue: usesPriceList ? value : undefined,
            SolitaireQuality: selected?.Quality ?? value,
            SolitaireColor: selected?.color,
          });
        }}
      />
      {row("Solitaire Carat", "SolitaireWeight", weights, 4, 8)}
    </Box>
  );
}
