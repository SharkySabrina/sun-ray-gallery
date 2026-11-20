import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 font-sans">
      <h2 className="text-foreground text-4xl">Not Found</h2>
      <p>Could not find requested resource</p>
      <Link
        href="/"
        className="bg-button hover:bg-button-hover text-button-foreground inline-block rounded-lg px-2 py-1 font-mono font-semibold transition"
      >
        Return Home
      </Link>
    </div>
  );
}
