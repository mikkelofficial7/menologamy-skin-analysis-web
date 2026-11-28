"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";

/** Real product photo (extracted from the DB's image_url), with a local
 * placeholder fallback for missing/broken images. `fit="cover"` (default)
 * crops to fill — used for thumbnails/grid cards. `fit="contain"` scales
 * the whole image down to fit, centered, with no cropping — used on the
 * product detail screen so the full product photo is always visible. */
export function ProductImage({
  src,
  alt,
  className,
  sizes = "200px",
  fit = "cover",
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  fit?: "cover" | "contain";
}) {
  const [errored, setErrored] = useState(false);
  const isPlaceholder = !src || errored;
  const imageSrc = isPlaceholder ? "/assets/products/product_placeholder.png" : src;

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        isPlaceholder && "bg-gradient-to-br from-secondary-dim to-mint-dim",
        !isPlaceholder && fit === "contain" && "bg-white",
        className
      )}
    >
      <Image
        src={imageSrc}
        alt={alt}
        fill
        sizes={sizes}
        className={fit === "contain" ? "object-contain" : "object-cover"}
        onError={isPlaceholder ? undefined : () => setErrored(true)}
      />
    </div>
  );
}
