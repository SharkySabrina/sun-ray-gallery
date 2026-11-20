import type { Metadata } from "next";
import { Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { InactivitySignOut } from "@/components/auth/inactivity-sign-out";

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant-garamond",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jebrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sun Ray Gallery",
  description: "",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <InactivitySignOut
          deploymentId={process.env.VERCEL_DEPLOYMENT_ID ?? "local"}
        />
        {children}
      </body>
    </html>
  );
}
