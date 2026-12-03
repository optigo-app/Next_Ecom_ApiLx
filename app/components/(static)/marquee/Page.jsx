"use client";

import React, { useMemo } from "react";
import { Box, Typography } from "@mui/material";
import "./Marquee.scss";

const MIN_ITEMS_PER_GROUP = 8; // repeat items until one group is wide enough to fill the screen

export default function Marquee({ Marquee: marquee }) {
  // The prop is the parsed ContentJson object
  const visible = marquee?.visible ?? true;
  const backgroundColor = marquee?.backgroundColor || "#6b7a00";
  const textColor = marquee?.textColor || "#ffffff";
  const speed = Number(marquee?.speed) > 0 ? Number(marquee.speed) : 20;

  const items = useMemo(
    () =>
      (Array.isArray(marquee?.items) ? marquee.items : []).filter(
        (it) => it?.text?.trim() || it?.imageUrl?.trim()
      ),
    [marquee]
  );

  if (!visible || items.length === 0) return null;

  // Repeat the items so a single group is always wider than the screen
  const repeat = Math.max(1, Math.ceil(MIN_ITEMS_PER_GROUP / items.length));
  const group = Array.from({ length: repeat }).flatMap((_, r) =>
    items.map((it) => ({ ...it, key: `${it.id}-${r}` }))
  );

  const renderGroup = (suffix, hidden = false) => (
    <Box className="marquee__group" aria-hidden={hidden || undefined}>
      {group.map((it) => (
        <Box key={`${it.key}-${suffix}`} className="marquee__item">
          {it.text?.trim() && (
            <Typography component="span" className="marquee__text">
              {it.text}
            </Typography>
          )}
          {it.imageUrl?.trim() && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="marquee__icon" src={it.imageUrl} alt="" loading="lazy" />
          )}
        </Box>
      ))}
    </Box>
  );

  return (
    <Box
      component="section"
      className="marquee"
      sx={{ backgroundColor, color: textColor }}
      style={{ "--marquee-duration": `${speed * repeat}s` }}
    >
      <Box className="marquee__track">
        {renderGroup("a")}
        {renderGroup("b", true)}
      </Box>
    </Box>
  );
}