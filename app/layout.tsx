import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ruby and Jürgen, Bali 2027",
  description: "Ruby and Jürgen are getting married on Nusa Lembongan.",
  icons: { icon: "/assets/1c2a749a0dddb8bffef23cf632ef1b0d.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/ruby-jurgen-regular.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/ruby-jurgen-bold.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
