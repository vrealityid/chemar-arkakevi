import type { Metadata } from "next";
import "./globals.css";

const isWorksheet = process.env.NEXT_PUBLIC_VARIANT === "worksheet";

export const metadata: Metadata = {
  title: isWorksheet
    ? "ChemAR Worksheet | Activity 3: Strong vs Weak Acid"
    : "ChemAR | Strong vs Weak Acid WebAR",
  description:
    "Interactive WebAR Chemistry learning media for Strong vs Weak Acids, Brønsted-Lowry proton transfer, CaCO3 reaction, and Bromothymol Blue titration.",
  ...(isWorksheet ? { robots: { index: false, follow: false } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
