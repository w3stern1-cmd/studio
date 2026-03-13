import type {Metadata, Viewport} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { FirebaseClientProvider } from "@/firebase/client-provider"

export const metadata: Metadata = {
  title: 'Geldjes - Personal Finance Wallet',
  description: 'Manage your finances with Apple Wallet style aesthetics.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Geldjes',
  },
  icons: {
    apple: [
      {
        url: 'data:image/svg+xml,%3Csvg width="180" height="180" viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg"%3E%3Crect width="180" height="180" rx="40" fill="%237E70CC"/%3E%3Cpath d="M50 70C50 64.4772 54.4772 60 60 60H120C125.523 60 130 64.4772 130 70V110C130 115.523 125.523 120 120 120H60C54.4772 120 50 115.523 50 110V70Z" fill="white" fill-opacity="0.2"/%3E%3Cpath d="M50 80C50 74.4772 54.4772 70 60 70H120C125.523 70 130 80V110C130 115.523 125.523 120 120 120H60C54.4772 120 50 115.523 50 110V80Z" fill="white"/%3E%3Ccircle cx="110" cy="95" r="5" fill="%237E70CC"/%3E%3C/svg%3E',
        sizes: '180x180',
        type: 'image/svg+xml',
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#1A1820',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="screen-orientation" content="portrait" />
        <meta name="x5-orientation" content="portrait" />
        <meta name="orientation" content="portrait" />
        <meta name="full-screen" content="yes" />
        <meta name="browsermode" content="application" />
      </head>
      <body className="font-body antialiased selection:bg-primary/30 h-full overflow-hidden bg-[#0D0C10]">
        <FirebaseClientProvider>
          {children}
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
