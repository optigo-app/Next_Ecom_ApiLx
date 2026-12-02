import React from 'react'
import { Box, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { AppConfig } from '@/app/(core)/constants/AppConfig';
import { activeBrand } from '@/app/env';

// AppConfig.shreediamond.static_block.block1

const ShowCaseBlock = () => {

  const brandConfig = AppConfig[activeBrand] || AppConfig.SonasonsApp;
  const block1 = 'https://images.pexels.com/photos/40761337/pexels-photo-40761337.jpeg' || brandConfig?.static_block?.block1 || "";

  return (
    <Box sx={{ mx: 1.5, my: 1.5 }}>
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          height: 380,
          borderRadius: "24px",
          backgroundImage: `url(${block1})`,
          backgroundSize: "cover",
          backgroundPosition: "center 20%",
          boxShadow: "0 12px 32px rgba(43,23,39,0.22)",
        }}
      >
        {/* Premium cinematic overlay */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(30,8,27,0.30) 0%, rgba(30,8,27,0.05) 40%, rgba(30,8,27,0.62) 100%)",
          }}
        />

        {/* Content */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            p: 2.75,
            color: "#fff",
          }}
        >
          {/* Eyebrow with divider line */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box sx={{ width: 26, height: "1px", bgcolor: "rgba(255,255,255,0.75)" }} />
            <Typography
              sx={{
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: 2.8,
                textTransform: "uppercase",
                opacity: 0.95,
              }}
            >
              — NEW COLLECTION {new Date().getFullYear()}
            </Typography>
          </Box>

          {/* Headline + CTA */}
          <Box>
            <Typography
              sx={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: 30,
                lineHeight: 1.15,
                letterSpacing: "0.2px",
              }}
            >
              Crafted to Shine
            </Typography>

            <Typography
              sx={{
                mt: 0.9,
                fontSize: 12.5,
                lineHeight: 1.55,
                opacity: 0.88,
                maxWidth: 250,
              }}
            >
              Discover timeless elegance designed for every occasion.
            </Typography>

            <Box
              sx={{
                mt: 2,
                display: "inline-flex",
                alignItems: "center",
                gap: 0.75,
                px: 2,
                py: 1,
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.65)",
                backgroundColor: "rgba(255,255,255,0.12)",
                backdropFilter: "blur(8px)",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: 0.4,
                cursor: "pointer",
              }}
            >
              Explore Collection
              <ArrowForwardIcon sx={{ fontSize: 15 }} />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default ShowCaseBlock
