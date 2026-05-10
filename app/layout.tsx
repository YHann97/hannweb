import type { Metadata } from "next";
import localFont from "next/font/local";
import './globals.css';

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://hannliew.vercel.app'),

  title: {
    default : "Hann's Website",
    template : "%s | Hann's Website",
  },

  description: "Always Making and Learning | Student",

  openGraph: {
    title: "Hann's Website",
    description: 'Always Making and Learning | Student',
    url: 'https://hannliew.vercel.app',
    siteName: "Hann Liew",
    locale: 'en_SG',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme ="light">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
