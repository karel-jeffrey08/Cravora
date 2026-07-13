import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Nav } from "@/components/nav";
import { CartProvider } from "@/components/cart-context";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cravora — SMVEC Lunch Delivery",
  description: "Campus food delivery for Sri Manakula Vinayagar Engineering College",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full">
        <Providers>
          <CartProvider>
            <Nav />
            <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
          </CartProvider>
        </Providers>
      </body>
    </html>
  );
}
