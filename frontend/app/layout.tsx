import "./globals.css";
import { Providers } from "./providers";
import { Source_Serif_4, IBM_Plex_Sans } from "next/font/google";

// Editorial serif for headlines — gravitas, weight, conservative.
const serif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

// Industrial technical sans for body & UI — used by engineering firms.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata = {
  title: "SiteSafe — HSE Compliance for South African Subcontractors",
  description: "Compliance management software for Eskom, Sasol and mining subcontractors. Track worker medicals, training and inductions in one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="font-sans antialiased text-stone-900" style={{ background: "#FAFAF7" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
