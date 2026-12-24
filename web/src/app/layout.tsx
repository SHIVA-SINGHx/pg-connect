import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Suspense } from "react";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { GoogleAuthProvider } from "@/components/auth/GoogleSignInButton";

export const metadata: Metadata = {
  title: "PGConnect — Find your space. Find your vibe.",
  description:
    "Verified PG discovery, interested seeker networking, and roommate matchmaking in Gurgaon (Sector 22, Cyber City, Udyog Vihar). Zero brokerage.",
  icons: {
    icon: "/pgconnect-icon.svg",
    shortcut: "/pgconnect-icon.svg",
    apple: "/pgconnect_logo.png",
  },
  keywords: [
    "PG in Gurgaon",
    "Roommates in Gurgaon",
    "Cyber City PG",
    "Sector 22 PG",
    "Udyog Vihar PG",
    "Zero Brokerage PG",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body className="min-h-full flex flex-col bg-surface text-on-surface pb-16 lg:pb-0 transition-colors duration-200">
        <ThemeProvider>
          <GoogleAuthProvider>
            <AuthProvider>
              <Suspense fallback={<div className="h-16 bg-pure-white border-b border-border-subtle" />}>
                <Navbar />
              </Suspense>
              <div className="flex-1 flex flex-col">{children}</div>
              <Footer />
            </AuthProvider>
          </GoogleAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
