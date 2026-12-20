import type { Metadata } from "next";
import { Agentation } from "agentation";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { cn } from "@/lib/utils";
import { BRAND_LOCKUP, getCanonicalSiteUrl } from "@/lib/site-config";
import { THEME_BOOTSTRAP } from "@/lib/theme-preference";
import "./globals.css";

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});

const SITE_DESCRIPTION =
  "Compare models, caching, batch pricing, and routing for your actual workloads. See estimated savings before sharing your email.";

export const metadata: Metadata = {
  metadataBase: new URL(getCanonicalSiteUrl()),
  title: {
    default: `${BRAND_LOCKUP} — Free LLM API Cost Estimator`,
    template: `%s · ${BRAND_LOCKUP}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: BRAND_LOCKUP,
    title: `${BRAND_LOCKUP} — Find where your LLM bill can shrink`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: `${BRAND_LOCKUP} — Find where your LLM bill can shrink`,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full",
        geistSans.variable,
        geistMono.variable,
        bricolageGrotesque.variable,
      )}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-full flex flex-col bg-sidebar text-foreground">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        {process.env.NODE_ENV === "development" ? <Agentation /> : null}
      </body>
    </html>
  );
}
