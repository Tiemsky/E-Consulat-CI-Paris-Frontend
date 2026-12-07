import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/auth-provider";
import { RouteProgress } from "@/components/shared/route-progress";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import "./globals.css";
import "./express-theme.css";

export const metadata: Metadata = {
  title: "Services Consulaires - Consulat Général de Côte d'Ivoire à Paris",
  description:
    "Portail de services consulaires - Accédez rapidement aux informations et démarches consulaires",
  applicationName: "e-Consulat Paris",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">
        <LocaleProvider>
          <RouteProgress />
          <AuthProvider>{children}</AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
