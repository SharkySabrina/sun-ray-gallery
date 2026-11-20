"use client";

import Image from "next/image";
import Link from "next/link";

type GalleryImage = {
  name: string;
  url: string;
  nickname?: string | null;
  slug?: string | null;
};

export function GalleryGrid({ images }: { images: GalleryImage[] }) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {images.map((image, index) => (
        <Link
          key={image.name}
          href={`/gallery/${encodeURIComponent(image.slug || image.name)}`}
          aria-label={`Open ${image.nickname || `image ${index + 1}`}`}
          className="group relative aspect-square w-full overflow-hidden rounded-xl border border-[#c99c4a]/60 bg-black/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99c4a]"
        >
          <Image
            src={image.url}
            alt={image.nickname || `Open ${image.name}`}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            loading={index === 0 ? "eager" : "lazy"}
            className="object-cover transition-transform duration-200 group-hover:scale-105"
          />
        </Link>
      ))}
    </div>
  );
}