import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NodeEasy | Codebase Intelligence & Dependency Mapper",
  description: "Interactive visual codebase dependency mapper and blast radius calculator with local project scanning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-[#08090C] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
        {children}
      </body>
    </html>
  );
}
