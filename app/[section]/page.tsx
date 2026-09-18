import type { Metadata } from "next";
import {
  CurrentlyThinking,
  IdeaVault,
  Notebook,
  Projects,
  TechEvolution,
  WorkshopTimeline,
} from "@/components";
import { redirect } from "next/navigation";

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
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (!sections.includes(section as Section)) {
    redirect("/");
  }

  const SectionPage = pages[section as Section];

  return <SectionPage />;
}
