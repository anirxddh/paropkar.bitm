import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Devanagari } from "next/font/google";
import { Notices } from "@/components/ui/Notice";
import "./globals.css";

// Headings and the brand. Only the weights we actually use are loaded.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

// Everything people read.
const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

// Plex Sans/Mono have no Devanagari glyphs, so "परोपकार" falls back to this.
const plexDeva = IBM_Plex_Sans_Devanagari({
  variable: "--font-plex-deva",
  subsets: ["devanagari"],
  weight: "500",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Paropkar · परोपकार",
  description:
    "Notes, PYQs, mess menus and senior advice for students of BIT Mesra, Deoghar, Jaipur, Noida and Patna.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plexMono.variable} ${plexSans.variable} ${plexDeva.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Notices />
      </body>
    </html>
  );
}
