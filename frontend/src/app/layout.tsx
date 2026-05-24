import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NextRound AI | Intelligent Resume & Interview Simulator",
  description: "NextRound AI is a production-grade AI-powered resume intelligence, ATS screening, job matching, and real-time interactive mock interview platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-[#08090d] text-gray-100 overflow-x-hidden antialiased">
        {children}
      </body>
    </html>
  );
}
