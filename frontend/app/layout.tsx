import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "../src/styles.css";
import "../src/register.css";
import "../src/brand.css";

export const metadata: Metadata = {
  title: "SomaliTraders Rank",
  description: "Verified Trading Leaderboard",
  icons: { icon: "/somtraders-logo.png" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html className="dark" lang="en" suppressHydrationWarning>
      <head>
        <Script id="theme-preference" strategy="beforeInteractive">
          {`const theme = localStorage.getItem("somalitraders-theme");
          document.documentElement.classList.toggle("dark", theme !== "light");`}
        </Script>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
