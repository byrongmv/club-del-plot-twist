import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import Footer from "@/components/Footer";
import { MobileNavProvider } from "@/components/MobileNavContext";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "El Club del Plot Twist",
  description:
    "El protagonista no es la película — es la voz de quien reseña.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${playfairDisplay.variable} ${inter.variable}`}>
      <body className="bg-ink text-cream font-body antialiased">
        <MobileNavProvider>
          {children}
          <Footer />
        </MobileNavProvider>
      </body>
    </html>
  );
}
