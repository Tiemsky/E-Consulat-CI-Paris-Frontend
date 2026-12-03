import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/auth-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "e-Consulat | Côte d’Ivoire à Paris",
  description:
    "Préparez et suivez vos démarches consulaires auprès du Consulat général de Côte d’Ivoire à Paris.",
  applicationName: "e-Consulat Paris",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
