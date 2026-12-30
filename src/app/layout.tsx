import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "My Wallet",
  description: "Personal savings, 365-day plan, and expense tracker.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${poppins.variable} ${poppins.className} bg-[#f8fafc] text-[#0b1f3a] antialiased selection:bg-[#0b1f3a] selection:text-white`}
      >
        {children}
      </body>
    </html>
  );
}
