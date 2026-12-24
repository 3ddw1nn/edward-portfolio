import type { Metadata } from "next";
import { Inter, Gloock } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Cursor } from "@/components/layout/Cursor";
import { Footer } from "@/components/layout/Footer";
import { PostHogProvider } from "@/components/PostHogProvider";

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const gloock = Gloock({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.edwardleedev.com"),
  title: "Edward Lee: Artist, Architect, Engineer",
  description:
    "Founder and CTO of CardDojo. I design and build web and mobile products, with a background in fine art and architecture.",
  // Title and description are left out here so each page's own are used in its share card.
  openGraph: {
    type: "website",
    siteName: "Edward Lee",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Edward Lee: Artist, Architect, Engineer" }],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [{ url: "/favicon.ico", type: "image/x-icon", sizes: "any" }],
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`scroll-smooth ${inter.variable} ${gloock.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `history.scrollRestoration = "manual"; window.scrollTo(0, 0);` }} />
      </head>
      <body className="flex min-h-screen flex-col bg-pitch font-sans text-tan antialiased" suppressHydrationWarning>
        <PostHogProvider>
          <Cursor />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </PostHogProvider>
      </body>
    </html>
  );
}
