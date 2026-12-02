import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { themeBootstrapScript } from "@/lib/ui/theme";
import { IS_STATIC } from "@/lib/deployment";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Blueprint AI — engineering packages for web and mobile products",
    template: "%s · Blueprint AI",
  },
  description:
    "Generate a validated, cross-referenced engineering package: requirements, architecture, data model, API contracts, security controls, test plans, and staged coding prompts.",
  applicationName: "Blueprint AI",
  authors: [{ name: "Blueprint AI" }],
  keywords: ["software architecture", "technical documentation", "requirements", "security review", "AI coding prompts"],
  openGraph: {
    type: "website",
    title: "Blueprint AI",
    description: "Validated engineering packages for web and mobile products.",
    siteName: "Blueprint AI",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Blueprint AI: ship the engineering plan before the code. Thirty-three linked documents from one deterministic pass.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blueprint AI",
    description: "Validated engineering packages for web and mobile products.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1117" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The nonce comes from middleware so the bootstrap script can run under a
  // strict, nonce-based CSP with no 'unsafe-inline' for scripts.
  //
  // A static export has no request, so it cannot read headers and has no CSP
  // header to attach a nonce to. The bootstrap script is skipped there: the
  // theme is still applied on the client after hydration, and the CDN build
  // ships a static CSP via the Pages headers file instead.
  const nonce = IS_STATIC ? undefined : (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {IS_STATIC ? null : (
          <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        )}
      </head>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="min-h-[60vh]">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
