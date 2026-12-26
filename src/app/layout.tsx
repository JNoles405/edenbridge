import type { Metadata, Viewport } from "next";
import { Cinzel, Geist } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { SHARE_PICTURE } from "./share";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  // Links in shared pictures must be whole addresses: Vercel names the live one.
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: "Edenbridge",
  description: "Grow a living city on the river valley of Edenbridge.",
  openGraph: { title: "Edenbridge", description: "Grow a living city on the river valley of Edenbridge.", siteName: "Edenbridge", type: "website", images: [SHARE_PICTURE] },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Edenbridge", statusBarStyle: "black-translucent" },
  icons: { icon: { url: "/icon-192.png", sizes: "192x192", type: "image/png" }, apple: "/apple-icon.png" },
};

// The game handles pinch itself (it zooms the map, not the page), so the
// browser's page zoom is off; otherwise a pinch on a panel zooms the whole UI.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0b0804",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="h-full">
        {/* Sign-in only once Clerk is set up; without keys the game runs signed out. */}
        {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.NEXT_PUBLIC_LOCAL_PLAYERS !== "1" ? <ClerkProvider>{children}</ClerkProvider> : children}
      </body>
    </html>
  );
}
