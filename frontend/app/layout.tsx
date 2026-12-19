import type { Metadata } from "next";
import {
  Big_Shoulders,
  Cormorant_Garamond,
  Creepster,
  Fredoka,
  Instrument_Sans,
  Mountains_of_Christmas,
  Orbitron,
  Pacifico,
  Playfair_Display,
} from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";
import "./auth.css";

const display = Big_Shoulders({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

// Theme fonts. `preload: false` keeps them off the critical path: the browser
// only downloads a font when a countdown using it is on screen.
// (next/font needs literal options, so no shared spread object here.)
const playfair = Playfair_Display({ subsets: ["latin"], preload: false, weight: ["700", "800"], style: ["normal", "italic"], variable: "--font-playfair" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], preload: false, weight: ["600", "700"], variable: "--font-cormorant" });
const fredoka = Fredoka({ subsets: ["latin"], preload: false, weight: ["500", "600", "700"], variable: "--font-fredoka" });
const orbitron = Orbitron({ subsets: ["latin"], preload: false, weight: ["700", "800"], variable: "--font-orbitron" });
const creepster = Creepster({ subsets: ["latin"], preload: false, weight: "400", variable: "--font-creepster" });
const xmas = Mountains_of_Christmas({ subsets: ["latin"], preload: false, weight: "700", variable: "--font-xmas" });
const pacifico = Pacifico({ subsets: ["latin"], preload: false, weight: "400", variable: "--font-pacifico" });

export const metadata: Metadata = {
  title: "Countdown",
  description: "Create a countdown and watch it run down to zero.",
};

const fontVars = [display, body, playfair, cormorant, fredoka, orbitron, creepster, xmas, pacifico]
  .map((f) => f.variable)
  .join(" ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
