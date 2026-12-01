import type { Metadata } from "next";
import { publicGraph } from "@/lib/public-identity";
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
  metadataBase: new URL("https://klab.nullorigin.tech"),
  alternates: { canonical: 'https://klab.nullorigin.tech/' },

  title: {
    default: "Ruben Caleb | Founder & CEO of Null Origin",
    template: "%s | Ruben Caleb",
  },
  description:
    "Ruben Caleb is the founder and CEO of Null Origin and a hands-on full-stack software engineer building Academiq, North Star and connected software systems.",

  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
  },

  openGraph: {
    title: "Ruben Caleb | Founder & CEO of Null Origin",
    description: "Founder & CEO of Null Origin and hands-on full-stack software engineer. Explore selected products, projects and engineering work.",
    url: "/",
    siteName: "Ruben Caleb Portfolio",
    type: "website",
    images: [
      {
        url: "https://klab.nullorigin.tech/og",
        width: 1200,
        height: 630,
        alt: "Ruben Caleb — Founder & CEO and full-stack software engineer",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Ruben Caleb | Founder & CEO of Null Origin",
    description: "Projects, experiments, and web development work.",
    images: [
      {
        url: "https://klab.nullorigin.tech/og",
        width: 1200,
        height: 630,
        alt: "Ruben Caleb — Founder & CEO and full-stack software engineer",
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
