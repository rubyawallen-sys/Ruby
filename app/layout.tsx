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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
