import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "DERMAS — India's First AI Skin & Hair OS",
  description: "AI-powered skin analysis, personalized routines, and Indian product dupes. Built for Indian skin tones, Indian climate, and Indian budgets.",
  keywords: ["AI skincare", "Indian skin analysis", "skin routine", "hair care", "product dupes", "ingredient scanner"],
  authors: [{ name: "DERMAS AI" }],
  openGraph: {
    title: "DERMAS — AI Skin & Hair OS",
    description: "Your personalized AI dermatologist for Indian skin.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${cormorantGaramond.variable} ${dmSans.variable} font-body antialiased`}>
        {children}
      </body>
    </html>
  );
}
