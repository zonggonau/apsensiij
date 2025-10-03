import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Sistem Absensi BKD Kabupaten Intan Jaya",
  description: "Sistem Informasi Absensi untuk Badan Kepegawaian Daerah Kabupaten Intan Jaya",
  keywords: ["BKD", "Intan Jaya", "Absensi", "Kepegawaian", "Next.js", "TypeScript"],
  authors: [{ name: "BKD Kabupaten Intan Jaya" }],
  openGraph: {
    title: "Sistem Absensi BKD Kabupaten Intan Jaya",
    description: "Sistem Informasi Absensi untuk Badan Kepegawaian Daerah Kabupaten Intan Jaya",
    url: "https://bkd.intanjaya.go.id",
    siteName: "BKD Intan Jaya",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sistem Absensi BKD Kabupaten Intan Jaya",
    description: "Sistem Informasi Absensi untuk Badan Kepegawaian Daerah Kabupaten Intan Jaya",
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
      >
        <AuthSessionProvider session={session}>{children}</AuthSessionProvider>
        <Toaster />
      </body>
    </html>
  );
}
