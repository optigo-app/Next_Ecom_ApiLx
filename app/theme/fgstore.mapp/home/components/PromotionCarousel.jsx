'use client'
import React, { useState } from "react";
import { Box, Typography } from "@mui/material";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import "swiper/css";

// --- MOCK DATA ---
const mockPromotions = [
  {
    id: 1,
    imageUrl: '/banner/2.jpg',
    color: "#FFD700", // Gold accent
  },
  {
    id: 2,
    imageUrl: '/banner/3.jpg',
    color: "#3F88C5", // Blue accent
  },
  {
    id: 3,
    imageUrl: '/banner/4.jpg',
    color: "#B03A2E", // Red accent
  },
  {
    id: 4,
    imageUrl: '/banner/5.jpg',
    color: "#B03A2E", // Red accent
  },
];

const PromotionCarousel = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentSlide = activeIndex + 1;
  const progress = (currentSlide / mockPromotions.length) * 100;

  return (
    <Box sx={{ position: "relative", width: "100%", maxWidth: "100%", pt: 0, px: 0 }}>
      <Box>
        <Swiper
          modules={[Autoplay]}
          slidesPerView={1}
          spaceBetween={0}
          loop={true}
          autoplay={{
            delay: 4000,
            disableOnInteraction: false,
          }}
          onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
        >
          {mockPromotions.map((promo) => (
            <SwiperSlide key={promo.id}>
              <SlideContent promo={promo} />
            </SwiperSlide>
          ))}
        </Swiper>
      </Box>
      <Box sx={{ position: "absolute", bottom: 12, right: 12, zIndex: 2, pointerEvents: "none" }}>
        <Box
          role="progressbar"
          aria-label="Promotion slides"
          aria-valuemin={0}
          aria-valuemax={mockPromotions.length}
          aria-valuenow={currentSlide}
          aria-valuetext={`Slide ${currentSlide} of ${mockPromotions.length}`}
          sx={{ width: 24, height: 24 }}
        >
          <Box component="svg" viewBox="0 0 56 56" aria-hidden="true" sx={{ display: "block", width: "100%", height: "100%" }}>
            <circle cx="28" cy="28" r="24" fill="none" stroke="#eee7dd" strokeWidth="4" />
            <Box
              component="circle"
              cx="28" cy="28" r="24" fill="none"
              stroke="#f24bf89a" strokeWidth="8" strokeLinecap="round"
              pathLength="100" strokeDasharray="100"
              strokeDashoffset={100 - progress}
              transform="rotate(-90 28 28)"
              sx={{
                transition: "stroke-dashoffset .4s ease",
                "@media (prefers-reduced-motion: reduce)": { transition: "none" },
              }}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

// Component for the individual slide content
const SlideContent = ({ promo }) => (
  <Box
    sx={{
      backgroundImage: `url(${promo.imageUrl})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      height: { xs: "280px", sm: "340px", md: "400px" },
      position: "relative",
      overflow: "hidden",
      cursor: "pointer",
    }}
  >
    {/* TEXT OVERLAY */}
    {promo.title && (
      <Box
        sx={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          p: 2,
          // Gradient for text contrast
          background: "linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0))",
          color: "#fff",
        }}
      >
        <Typography variant="h6" fontWeight={700} sx={{ color: promo.color || "#fff", lineHeight: 1.2 }}>
          {promo.title}
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          {promo.subtitle}
        </Typography>
      </Box>
    )}
  </Box>
);

export default PromotionCarousel;





























//  {/* --- Hero Slider Section (Swiper) --- */}
//           <Box
//               sx={{
//                   // Customizing Swiper pagination dots to match the image
//                   '& .swiper-pagination': { bottom: '12px !important' },
//                   '& .swiper-pagination-bullet': {
//                       bgcolor: 'rgba(255,255,255,0.4)',
//                       opacity: 1,
//                       width: 6,
//                       height: 6,
//                       transition: 'all 0.3s ease'
//                   },
//                   '& .swiper-pagination-bullet-active': {
//                       bgcolor: 'white',
//                       width: '16px',
//                       borderRadius: '8px'
//                   },
//                   //   Custom Pagination Styling
//                       "& .swiper-pagination": {
//                         position: "relative", // Position above the carousel, not absolutely at the bottom
//                         mt: 2,
//                         mb: 0,
//                         bottom: "unset !important",
//                       },
//                       "& .swiper-pagination-bullet": {
//                         width: "8px",
//                         height: "8px",
//                         transition: "all 0.3s ease",
//                         opacity: 0.6,
//                         background: "rgba(0,0,0,0.5)", // Default dot color
//                         margin: "0 2px",
//                       },
//                       // Active dot style - longer and primary color
//                       "& .swiper-pagination-bullet-active": {
//                         width: "28px",
//                         borderRadius: "4px",
//                         opacity: 1,
//                         background: "linear-gradient(135deg, #3a3dff 0%, #5f71ff 40%, #2b1aff 100%)", // iOS Blue for premium feel
//                       },
//               }}
//           >
//               <Swiper
//                   modules={[Pagination]}
//                   pagination={{ clickable: true }}
//                   spaceBetween={16}
//                   slidesPerView={1}
//                   style={{
//                       marginRight:0
//                   }}
//               >
//                   {/* Slide 1 */}
//                   {Array.from({ length: 3 }, (_, i) => (
//                       <SwiperSlide key={i}>
//                           <Box
//                               sx={{
//                                   borderRadius: '20px',
//                                   p: 2,
//                                   display: 'flex',
//                                   position: 'relative',
//                                   overflow: 'hidden',
//                                   minHeight: '190px',
//                                   border: '0.2px solid #ddd',
//                                   background: `url(${ImageLits[i]}) no-repeat`,
//                                   backgroundSize: 'cover',
//                                   alignItems: 'center',
//                                   inset: 5
//                               }}
//                           >
//                               {/* Text Content */}
//                               <Box sx={{ zIndex: 2, maxWidth: '65%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
//                                   <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5, letterSpacing: '-0.5px' }}>
//                                       iPhone 16 Pro
//                                   </Typography>
//                                   <Typography sx={{ fontSize: '0.8rem', mb: 3, lineHeight: 1.4 }}>
//                                       Extraordinary Visual<br />& Exceptional Power
//                                   </Typography>
//                                   <Button
//                                       variant="contained"
//                                       disableElevation
//                                       sx={{
//                                           borderRadius: '50px',
//                                           textTransform: 'none',
//                                           fontWeight: 600,
//                                           fontSize: '0.8rem',
//                                           px: 2.5,
//                                           py: 0.8,
//                                       }}
//                                   >
//                                       Shop Now
//                                   </Button>
//                               </Box>
//                           </Box>
//                       </SwiperSlide>
//                   ))}
//               </Swiper>
//           </Box>
