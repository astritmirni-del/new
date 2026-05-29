/**
 * OptimizedImage component — Progressive image loading like Temu/Booking
 * - Placeholder blur
 * - Progressive loading
 * - Automatic format selection (WebP)
 * - Intersection Observer for lazy loading
 */

import { useState, useEffect, useRef, CSSProperties, memo } from "react";
import { preloadImage, getOptimizedImageUrl } from "@/lib/image-optimization";

interface OptimizedImageProps {
  src?: string | null;
  alt: string;
  placeholder?: string;
  className?: string;
  width?: number;
  height?: number;
  style?: CSSProperties;
  priority?: boolean;
  onLoad?: () => void;
}

const OptimizedImage = memo(function OptimizedImage({
  src,
  alt,
  placeholder,
  className = "",
  width,
  height,
  style = {},
  priority = false,
  onLoad,
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(priority);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!src) return;

    const observerTarget = imgRef.current;
    if (!observerTarget) return;

    if (priority) {
      // High priority images load immediately
      setImageSrc(getOptimizedImageUrl(src));
      return;
    }

    // Use Intersection Observer for lazy loading
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setImageSrc(getOptimizedImageUrl(src));
            if (observerTarget && observer) {
              observer.unobserve(observerTarget);
            }
          }
        });
      },
      {
        rootMargin: "50px",
        threshold: 0.01,
      }
    );

    observer.observe(observerTarget);

    return () => {
      if (observerTarget) {
        observer.unobserve(observerTarget);
      }
    };
  }, [src, priority]);

  const handleLoad = () => {
    setIsLoaded(true);
    if (onLoad) onLoad();
  };

  return (
    <img
      ref={imgRef}
      src={imageSrc || placeholder}
      alt={alt}
      width={width}
      height={height}
      className={`${className} ${isLoaded ? "opacity-100" : "opacity-60"} transition-opacity duration-300`}
      style={style}
      loading={priority ? "eager" : "lazy"}
      onLoad={handleLoad}
      decoding="async"
    />
  );
});

OptimizedImage.displayName = "OptimizedImage";

export { OptimizedImage };
