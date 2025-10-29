import "./globals.css"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import AppWrapper from "@/components/AppWrapper"
import { AppProvider } from "./context/AppContext"
import { DownloadQueueProvider } from "./context/DownloadQueueContext"
import { Toaster } from "sonner"
import type React from "react"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "BeatSnap - Discover, Search & Personalize Your Music",
  description:
    "Welcome to BeatSnap, your interactive mobile web app for exploring new music, smart search, personal library management, and personalized profile settings.",
  keywords:
    "BeatSnap, music app, discover music, smart search, personal library, profile settings, interactive music, unlimited streaming, mobile music, Next.js app",
  openGraph: {
    title: "BeatSnap Music App - Discover, Search & Personalize Your Music",
    description:
      "Dive into BeatSnap: explore a vast library of songs, use smart search to find your favorites, manage your personal collection, and adjust your profile settings effortlessly.",
    url: "https://beatsnap.vercel.app",
    type: "website",
    images: [
      {
        url: "https://t4.ftcdn.net/jpg/09/54/70/31/360_F_954703113_XIMcMH1Peb60JosrmAt0NFJEdnnCNpU9.jpg",
        width: 1200,
        height: 630,
        alt: "BeatSnap Music App",
      },
    ],
  },
}

export const viewport = {
  themeColor: "#FF6F61",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="BeatSnap" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512x512.png" />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <ThemeProvider 
          attribute="class" 
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AppProvider>
            <DownloadQueueProvider>
              <AppWrapper>
                {children}
              </AppWrapper>
              <Toaster position="top-center" richColors />
            </DownloadQueueProvider>
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
