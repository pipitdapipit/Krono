import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { QuickCapture } from "@/components/QuickCapture";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Krono",
  description: "Catatan kerja pribadi: lempar list, AI merapikannya jadi to-do.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`dark ${inter.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <QuickCapture />
      </body>
    </html>
  );
}
