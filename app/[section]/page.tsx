import type { Metadata } from "next";
import {
  CurrentlyThinking,
  IdeaVault,
  Notebook,
  Projects,
  TechEvolution,
  WorkshopTimeline,
} from "@/components";
import { notFound } from "next/navigation";
import {publicIdentity} from "@/lib/public-identity";

const sections = [
  "thinking",
  "timeline",
  "projects",
  "ideas",
  "technologies",
  "notebook",
] as const;

type Section = (typeof sections)[number];

const pages: Record<Section, React.ComponentType> = {
  thinking: CurrentlyThinking,
  timeline: WorkshopTimeline,
  projects: Projects,
  ideas: IdeaVault,
  technologies: TechEvolution,
  notebook: Notebook,
};

const titles: Record<Section, string> = {
  thinking: "Currently Thinking",
  timeline: "Evolution",
  projects: "Projects",
  ideas: "Idea Vault",
  technologies: "Technologies",
  notebook: "Notebook",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;

  if (!sections.includes(section as Section)) {
    return {};
  }

  return {
    title: titles[section as Section],
    alternates:{canonical:publicIdentity.portfolioOrigin+"/"+section},
    openGraph:{url:publicIdentity.portfolioOrigin+"/"+section,title:titles[section as Section]+" | Ruben Caleb",type:'website',siteName:'Ruben Caleb',description:'Selected work and full-stack engineering by Ruben Caleb, founder and CEO of Null Origin.',images:[{url:publicIdentity.portfolioOrigin+'/og',width:1200,height:630,alt:'Ruben Caleb — founder and full-stack software engineer'}]},
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (!sections.includes(section as Section)) {
    notFound();
  }

  const SectionPage = pages[section as Section];

  return <SectionPage />;
}
