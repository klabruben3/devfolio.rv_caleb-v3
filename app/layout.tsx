import type { Metadata } from "next";
import { publicGraph, publicIdentity } from "@/lib/public-identity";
import MotionPreferences from '@/components/features/MotionPreferences';
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import {
  ChatInstance,
  ConnectionStatus,
  FixedContent,
  Footer,
  GlobalStyles,
  LivePresence,
  Nav,
} from "@/components";
import {
  AuthProvider,
  ChatContextProvider,
  LoginContextProvider,
  PinContextProvider,
  SectionContextProvider,
  VisitorProvider,
} from "@/context";

export const metadata: Metadata = {
  metadataBase: new URL(publicIdentity.portfolioOrigin),
  alternates: { canonical: publicIdentity.portfolioOrigin + '/' },

  title: {
    default: "Ruben Caleb | Full-stack Software Engineer | Founder & CEO, Null Origin",
    template: "%s | Ruben Caleb",
  },
  description:
    "Ruben Caleb, full-stack software engineer and Founder & CEO of Null Origin. Academic tools, document processing, authenticated workflows and grounded AI integration.",

  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
  },

  openGraph: {
    title: "Ruben Caleb | Full-stack Software Engineer | Founder & CEO, Null Origin",
    description: "Full-stack software engineer and Founder & CEO, Null Origin. Explore practical applications, document processing and grounded AI integration.",
    url: "/",
    siteName: "Ruben Caleb Portfolio",
    type: "website",
    images: [
      {
        url: publicIdentity.portfolioOrigin + '/og',
        width: 1200,
        height: 630,
        alt: "Ruben Caleb — Full-stack software engineer and Founder & CEO",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Ruben Caleb | Full-stack Software Engineer | Founder & CEO, Null Origin",
    description: "Full-stack software engineering, data workflows, automation and grounded AI integration.",
    images: [
      {
        url: publicIdentity.portfolioOrigin + '/og',
        width: 1200,
        height: 630,
        alt: "Ruben Caleb — Full-stack software engineer and Founder & CEO",
      },
    ],
  },

  keywords: [
    "Ruben Caleb",
    "Full-Stack Developer",
    "Next.js",
    "React",
    "TypeScript",
    "Web Developer",
    "Portfolio",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(publicGraph).replaceAll('<',String.fromCharCode(92)+'u003c')}} />
        <div
          className="bg-[#0D0D0B] min-h-screen text-[#F0EDE6]"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          <MotionPreferences><VisitorProvider>
            <AuthProvider>
              <SectionContextProvider>
                <GlobalStyles />

                {/* Background Features */}
                <FixedContent />

                {/* Fixed header */}
                <LoginContextProvider>
                  <PinContextProvider>
                    <LivePresence />

                    <Nav />
                    <ChatContextProvider>
                      <ChatInstance />
                    </ChatContextProvider>
                  </PinContextProvider>

                  {/* Upon offline */}
                  <ConnectionStatus />
                  <main className="py-24">{children}</main>
                </LoginContextProvider>
              </SectionContextProvider>
              <Footer />
            </AuthProvider>
          </VisitorProvider></MotionPreferences>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
