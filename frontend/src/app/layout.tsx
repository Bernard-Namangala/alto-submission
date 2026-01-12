import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { Providers } from '@/lib/providers';

const figtree = Figtree({
  subsets: ["latin"],
  variable: '--font-figtree',
});

export const metadata: Metadata = {
  title: "Alto - Programmable Invoicing",
  description: "Create invoices that pay themselves",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={figtree.className}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
