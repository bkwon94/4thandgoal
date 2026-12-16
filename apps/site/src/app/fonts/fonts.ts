import localFont from "next/font/local";
import "./fallback.css";

// WARNING: The next/font Arial fallback reflows text and breaks mono columns, so fallback.css holds sized faces and adjustFontFallback stays false.
export const spaceGrotesk = localFont({
  src: "./space-grotesk/space-grotesk-latin-variable.woff2",
  weight: "300 700",
  display: "swap",
  preload: true,
  adjustFontFallback: false,
  fallback: ["Space Grotesk Fallback", "Arial", "sans-serif"],
  variable: "--font-space-grotesk",
});

export const jetbrainsMono = localFont({
  src: "./jetbrains-mono/jetbrains-mono-latin-variable.woff2",
  weight: "500 800",
  display: "swap",
  preload: true,
  adjustFontFallback: false,
  fallback: ["JetBrains Mono Fallback", "Menlo", "Courier New", "monospace"],
  variable: "--font-jetbrains-mono",
});

export const fontVariables = `${spaceGrotesk.variable} ${jetbrainsMono.variable}`;
