import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GH Squads — Plataforma de Inteligência Criativa",
  description: "Squads de IA para agências criativas de alta performance",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body
        className={`${outfit.variable} antialiased min-h-screen bg-[#050505] text-gray-100`}
      >
        {children}
      </body>
    </html>
  );
}
