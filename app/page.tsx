import Link from "next/link";

import { CopyrightYear } from "@/components/copyright-year";

export const metadata = {
  title: "Home - Sun Ray Gallery",
  description: "Sunny's photo collection, gathered in one place.",
};

export default function HomePage() {
  return (
    <div
      className="flex min-h-svh flex-col bg-fixed text-foreground"
      style={{
        backgroundImage:
          "linear-gradient(135deg, #090909 0%, #171714 48%, #877254 100%)",
      }}
    >
      <header className="border-b border-white/15">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
          <Link
            href="/"
            className="font-semibold tracking-[0.12em] text-foreground"
          >
            Sun Ray Gallery
          </Link>

          <nav className="flex items-center gap-5 text-sm">
            <Link href="/gallery" className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:text-button-hover-foreground hover:bg-button-hover">
              Gallery
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-16 sm:px-6 sm:py-24">
        <section className="max-w-3xl">
          <p className="text-sm font-semibold tracking-[0.18em] text-[#e9bd70]">
            SUNNY&apos;S PHOTO COLLECTION
          </p>

          <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-6xl">
            Moments worth
            <span className="block text-[#e9bd70]">keeping in the light.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-7 text-[#e2d8c7] sm:text-lg sm:leading-8">
            Sun Ray Gallery is a place to bring Sunny&apos;s favorite photos
            together: everyday snapshots, special occasions, and the little
            moments that become lasting memories.
          </p>

          <Link
            href="/gallery"
            className="mt-8 inline-flex rounded-md bg-button px-6 py-3 font-semibold text-button-foreground transition hover:text-button-hover-foreground hover:bg-button-hover"
          >
            Explore the gallery
          </Link>
        </section>

        <section className="mt-20 max-w-3xl border-t border-white/20 pt-8">
          <h2 className="text-2xl font-semibold text-[#e9bd70]">
            A little space for Sunny&apos;s memories
          </h2>

          <p className="mt-4 leading-7 text-[#e2d8c7]">
            Browse the collection, revisit favorite moments, and enjoy each
            picture at your own pace. The gallery is open to visitors; signing
            in is for the people who manage and add photos.
          </p>
        </section>
      </main>

      <footer className="border-t border-white/15">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-sm text-[#d5c9ad] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <CopyrightYear />
          <span>Sunny&apos;s photos, gathered in one place.</span>
        </div>
      </footer>
    </div>
  );
}

