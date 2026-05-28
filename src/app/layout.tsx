import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const APP_TITLE = "DataPilot AI — AI Data Analyst Agent";
const APP_DESCRIPTION =
  "Upload a CSV, ask questions in plain English, and get AI-powered charts, Python code, and business insights. Your data never leaves your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: APP_TITLE,
    template: "%s · DataPilot AI",
  },
  description: APP_DESCRIPTION,
  applicationName: "DataPilot AI",
  keywords: [
    "AI",
    "Data Analysis",
    "CSV Analysis",
    "Claude",
    "Anthropic",
    "Pandas",
    "Plotly",
    "Pyodide",
    "Browser Python",
    "Data Analyst Agent",
  ],
  authors: [{ name: "DataPilot AI" }],
  creator: "DataPilot AI",
  openGraph: {
    type: "website",
    url: APP_URL,
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    siteName: "DataPilot AI",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
