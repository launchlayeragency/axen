import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default:"AXENTRALAB — Premium Trading Technology", template:"%s | AXENTRALAB" },
  description:"Premium trading algorithms, Expert Advisors, indicators and advanced trading tools.",
  openGraph: {
    title:"AXENTRALAB — Premium Trading Technology",
    description:"Premium trading algorithms, Expert Advisors, indicators and advanced trading tools.",
    type:"website",
  },
  robots:{ index:true, follow:true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} data-scroll-behavior="smooth">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
