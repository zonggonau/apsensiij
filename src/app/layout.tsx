import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import AuthSessionProvider from "@/components/providers/session-provider";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "Sistem Absensi BKD Kabupaten Intan Jaya",
  description: "Sistem Informasi Absensi untuk Badan Kepegawaian Daerah Kabupaten Intan Jaya",
  manifest: "/manifest.json",
  keywords: ["BKD", "Intan Jaya", "Absensi", "Kepegawaian", "Next.js", "TypeScript", "PWA"],
  authors: [{ name: "BKD Kabupaten Intan Jaya" }],
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: "Sistem Absensi BKD Kabupaten Intan Jaya",
    description: "Sistem Informasi Absensi untuk Badan Kepegawaian Daerah Kabupaten Intan Jaya",
    url: "https://absensi.intanjayakab.go.id",
    siteName: "Absensi ASN Intan Jaya",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sistem Absensi BKD Kabupaten Intan Jaya",
    description: "Sistem Informasi Absensi untuk Badan Kepegawaian Daerah Kabupaten Intan Jaya",
  },
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Absensi BKD",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession(authOptions);
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        suppressHydrationWarning={true}
      >
        <AuthSessionProvider session={session}>{children}</AuthSessionProvider>
        <Toaster />
      </body>
    </html>
  );
}
