import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";

interface Props {
  images: string[];
  alt: string;
  className?: string;
  /** Show the thumbnail strip under the main image. */
  thumbnails?: boolean;
}

export const ProductGallery = ({ images, alt, className, thumbnails = true }: Props) => {
  const [idx, setIdx] = useState(0);
  useEffect(() => { setIdx(0); }, [images.join("|")]);

  if (images.length === 0) {
    return (
      <div className={cn("bg-muted flex items-center justify-center text-muted-foreground", className)}>
        <ImageOff className="w-6 h-6" />
      </div>
    );
  }

  const go = (d: number) => setIdx((i) => (i + d + images.length) % images.length);

  return (
    <div className="space-y-2">
      <div className={cn("relative overflow-hidden bg-muted group/gallery", className)}>
        <img src={images[idx]} alt={`${alt} — photo ${idx + 1}`} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {images.length > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={(e) => { e.preventDefault(); e.stopPropagation(); go(-1); }}
              className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-1.5 opacity-0 group-hover/gallery:opacity-100 focus:opacity-100 transition-opacity">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" aria-label="Next photo" onClick={(e) => { e.preventDefault(); e.stopPropagation(); go(1); }}
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-1.5 opacity-0 group-hover/gallery:opacity-100 focus:opacity-100 transition-opacity">
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
              {images.map((_, i) => (
                <button key={i} type="button" aria-label={`Show photo ${i + 1}`}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx(i); }}
                  className={cn("h-1.5 rounded-full transition-all", i === idx ? "w-5 bg-primary" : "w-1.5 bg-background/70")} />
              ))}
            </div>
          </>
        )}
      </div>

      {thumbnails && images.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {images.map((src, i) => (
            <button key={src + i} type="button" onClick={() => setIdx(i)} aria-label={`Preview photo ${i + 1}`}
              className={cn("w-14 h-14 rounded-lg overflow-hidden border-2 transition-all", i === idx ? "border-primary scale-105" : "border-transparent opacity-70 hover:opacity-100")}>
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
