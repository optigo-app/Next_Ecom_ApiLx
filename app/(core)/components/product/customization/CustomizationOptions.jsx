"use client";

import { useId, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";

export default function CustomizationOptions({ title, options, value, onChange, columns = 3, previewCount = columns * 2, disabled = false }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  if (!options.length) return null;

  const selected = options.find((option) => option.value === value);
  const preview = options.slice(0, previewCount);
  const hasMore = previewCount != null && options.length > previewCount;
  const showSelected = hasMore && selected && !preview.includes(selected);
  const visible = !hasMore || expanded ? options : showSelected ? [...preview.slice(0, -1), selected] : preview;

  return (
    <Box component="section" aria-labelledby={id}>
      <Typography id={id} component="h3" sx={{ mb: 1.25, fontSize: 15, fontWeight: 650, color: "#202020" }}>
        {title}
      </Typography>
      <Box
        id={`${id}-options`}
        role="group"
        aria-labelledby={id}
        sx={{ display: "grid", gap: { xs: 1, sm: 1.25 }, gridTemplateColumns: {
          xs: `repeat(${Math.min(columns, 3)}, minmax(0, 1fr))`,
          sm: `repeat(${columns}, minmax(0, 1fr))`,
        } }}
      >
        {visible.map((option) => (
          <ButtonBase
            key={option.value}
            type="button"
            disableRipple
            disabled={disabled}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            sx={{
              minHeight: 44, minWidth: 0, px: 1, py: 1, gap: 0.5, border: "1px solid #d5d5d5",
              borderRadius: "5px", bgcolor: "#fff", color: "#303030", flexDirection: "column",
              fontSize: 13, lineHeight: 1.35, textAlign: "center", overflowWrap: "anywhere",
              "&[aria-pressed='true']": { borderColor: "#171717", boxShadow: "inset 0 0 0 1px #171717", bgcolor: "#faf9f6", color: "#171717", fontWeight: 650 },
              "&:hover": { borderColor: "#777" },
              "&.Mui-focusVisible": { outline: "2px solid #575757", outlineOffset: 2 },
              ...(option.swatch && {
                position: "relative", overflow: "hidden", alignItems: "flex-start", textAlign: "left",
                minHeight: 60, pl: "calc(20% + 9px)", borderRadius: "9px",
                "&[aria-pressed='true']::after": {
                  content: '""', position: "absolute", inset: 0, pointerEvents: "none",
                  borderRadius: "inherit", boxShadow: "inset 0 0 0 1px #171717",
                },
              }),
            }}
          >
            {option.swatch && (
              <Box aria-hidden sx={{ position: "absolute", insetBlock: 0, insetInlineStart: 0, width: "20%", background: option.swatch }} />
            )}
            <span>{option.label}</span>
            {option.note && <Box component="span" sx={{ fontSize: 10, fontWeight: 400, color: "#626262" }}>{option.note}</Box>}
          </ButtonBase>
        ))}
      </Box>
      {hasMore && (
        <ButtonBase
          type="button"
          aria-expanded={expanded}
          aria-controls={`${id}-options`}
          onClick={() => setExpanded((current) => !current)}
          sx={{ mt: 0.5, minHeight: 36, color: "#333", fontSize: 12, textDecoration: "underline", textUnderlineOffset: 3 }}
        >
          {expanded ? "Show fewer options" : `Show all ${options.length} options`}
        </ButtonBase>
      )}
    </Box>
  );
}
