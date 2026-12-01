import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NodeEasy — Codebase Dependency Mapper",
  description:
    "Interactive codebase dependency graph, blast radius calculator, and cycle detector.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-[#0B0B0C] text-[#F4F4F5] selection:bg-[#38BDF8]/25 selection:text-[#F4F4F5]">
        {children}
      </body>
    </html>
  );
}
