/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Compass, Camera, Sparkles } from "lucide-react";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null | undefined;
  alt: string;
  className?: string;
  fallbackText?: string;
  iconType?: "compass" | "camera" | "sparkles";
}

export default function SafeImage({
  src,
  alt,
  className = "",
  fallbackText = "",
  iconType = "compass",
  ...props
}: SafeImageProps) {
  const [errorOccurred, setErrorOccurred] = useState(false);
  const [tryProxy, setTryProxy] = useState(true);

  // Reset error state when image source changes so we don't carry over failure states
  React.useEffect(() => {
    setErrorOccurred(false);
    setTryProxy(true);
  }, [src]);

  // Try direct URL first, then fall back to proxy if requested
  const finalSrc = tryProxy && src && typeof src === "string" && (src.startsWith("http://") || src.startsWith("https://")) && !src.startsWith("/api/image-proxy")
    ? `/api/image-proxy?url=${encodeURIComponent(src)}&prompt=${encodeURIComponent(alt)}`
    : src;

  if (errorOccurred || !finalSrc) {
    const displayInitials = (fallbackText || alt || "")
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .substring(0, 3)
      .toUpperCase();

    return (
      <div
        className={`${className} bg-gradient-to-br from-[#121212] via-[#1a1813] to-[#080808] border border-white/10 flex flex-col items-center justify-center p-4 relative overflow-hidden select-none`}
        title={`Image load failed. Displaying blueprint for ${alt}`}
      >
        {/* Abstract blueprint grid effect */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:16px_16px] opacity-40 pointer-events-none" />
        
        {/* Golden vignette accent */}
        <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-[#d4af37]/5 rounded-full blur-xl pointer-events-none" />
        <div className="absolute -top-10 -left-10 w-24 h-24 bg-white/5 rounded-full blur-xl pointer-events-none" />

        <div className="relative flex flex-col items-center text-center z-10 space-y-1">
          <div className="w-9 h-9 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/20 flex items-center justify-center text-[#d4af37]">
            {iconType === "camera" ? (
              <Camera className="w-4 h-4" />
            ) : iconType === "sparkles" ? (
              <Sparkles className="w-4 h-4" />
            ) : (
              <Compass className="w-4 h-4 animate-spin-slow" />
            )}
          </div>
          <span className="text-[13px] font-bold font-serif text-[#d4af37] tracking-wider uppercase mt-1">
            {displayInitials}
          </span>
          <span className="text-[9px] font-mono text-white/40 uppercase max-w-[90%] truncate">
            {alt}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={finalSrc ?? undefined}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!tryProxy && src && (src.startsWith("http://") || src.startsWith("https://")) && !src.startsWith("/api/image-proxy")) {
          console.warn("Direct load failed for image. Trying proxy fallback:", src);
          setTryProxy(true);
        } else {
          console.warn("Failed to load image at URL via both direct and proxy:", finalSrc);
          setErrorOccurred(true);
        }
      }}
      className={className}
      {...props}
    />
  );
}
