import type { Metadata } from "next";
import "./globals.css";
import { Provider } from "@/components/provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { appUrl } from "@/lib/config";
export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: "Casamalabar — Authentic flavours, rooted in Kerala",
    template: "%s | Casamalabar",
  },
  description:
    "Discover whole spices, fragrant seeds and Kerala kitchen essentials, carefully packed for everyday cooking.",
  openGraph: { type: "website", siteName: "Casamalabar", locale: "en_IN" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Provider>
          <Header />
          {children}
          <Footer />
        </Provider>
      </body>
    </html>
  );
}
