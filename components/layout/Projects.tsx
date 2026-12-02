"use client";

import { projects, statusStyles, medusaParserCheck } from "@/data";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import ProjectIcon from "../ui/ProjectIcon";
import TypeFast from "../features/TypeFast";
import { X } from "lucide-react";
import { motion } from "motion/react";

export default function Projects() {
  return <Suspense fallback={<section className="px-4 lg:px-8" aria-label="Projects">Loading projects…</section>}><ProjectBrowser /></Suspense>;
}

function ProjectBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("project");
  const active = projects.find((item) => item.id === requested)?.id ?? projects[0].id;
  const [showPreview, setShowPreview] = useState(false);

  const project = projects.find((p) => p.id === active)!;

  const selectProject = (id: string) => {
    router.push(`/projects?project=${id}`, { scroll: false });
    setShowPreview(false);
  };

  return (
    <section id="projects" className="px-4 lg:px-8">
      {/* Section heading */}
      <div className="flex items-baseline gap-6 mb-16">
        <span
          className="text-[#7A7A6A]/20 font-mono select-none"
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "5rem",
            fontWeight: 500,
            lineHeight: 1,
          }}
        >
          04
        </span>

        <div>
          <h2
            className="text-[#F0EDE6] leading-tight"
            style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: "clamp(2rem, 4vw, 3.5rem)",
            }}
          >
            Projects
          </h2>

          <TypeFast
            className="text-[#7A7A6A] text-sm mt-1"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            text="Case studies, not cards. Every project is a question that needed
            answering."
            elementType={"p"}
            delay={50}
          />
        </div>
      </div>

      {/* Mobile project selector */}
      <div className="lg:hidden mb-8">
        <label
          htmlFor="project-selector"
          className="block text-sm tracking-widest uppercase text-[#E9B44C]/70 mb-2"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          Select project
        </label>

        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-10"><ProjectIcon projectId={project.id} size={28} /></span>
          <select
            id="project-selector"
            value={active}
            onChange={(event) => selectProject(event.target.value)}
            className="
              w-full
              appearance-none
              border
              border-[rgba(240,237,230,0.12)]
              bg-[#131310]
              text-[#F0EDE6]
              pl-18
              py-3
              pr-12
              outline-none
              cursor-pointer
              focus:border-[#E9B44C]/50
              transition-colors
            "
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: "14px",
            }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.status}
              </option>
            ))}
          </select>

          {/* Custom dropdown indicator */}
          <span
            className="
              pointer-events-none
              absolute
              right-4
              top-1/2
              -translate-y-1/2
              text-[#E9B44C]/70
              text-xs
            "
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            ↓
          </span>
        </div>

        <p
          className="text-sm text-[#7A7A6A] mt-2"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          {project.kind} / {project.year}
        </p>
      </div>

      {/* Project browser */}
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        {/* Desktop project index */}
        <div
          className="
            hidden
            lg:flex
            flex-col
            gap-2
            lg:w-64
            shrink-0
            lg:max-h-100
            lg:overflow-y-scroll
            lg:pr-3
            lg:pt-1
            project-scrollbar
          "
        >
          {projects.map((p, i) => (
            <button
              key={p.id}
              aria-pressed={active === p.id}
              onClick={() => selectProject(p.id)}
              className={`
                text-left
                px-4
                py-3
                border
                transition-all
                cursor-pointer
                shrink-0
                ${
                  active === p.id
                    ? "border-[#E9B44C]/40 bg-[#E9B44C]/5 text-[#E9B44C]"
                    : "border-[rgba(240,237,230,0.08)] text-[#F0EDE6]/60 hover:text-[#F0EDE6] hover:border-[rgba(240,237,230,0.15)]"
                }
              `}
              style={{
                transform: `rotate(${i % 2 === 0 ? -0.4 : 0.6}deg)`,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 flex items-center gap-2"><ProjectIcon projectId={p.id} size={28} /><span>{p.name}</span></span>

                <span
                  className={`
                    text-sm
                    font-mono
                    shrink-0
                    ${statusStyles[p.status] || "text-[#7A7A6A]"}
                  `}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {p.status}
                </span>
              </div>

              <div className="text-sm text-[#7A7A6A] mt-0.5">
                {p.tagline}
              </div>
            </button>
          ))}
        </div>

        {/* Selected project */}
        <div
          className="
            relative
            flex-1
            min-w-0
            border
            border-[rgba(240,237,230,0.1)]
          "
          style={{
            transform: "rotate(0.2deg)",
            backgroundColor: showPreview ? "rgba(19,19,16,0.5)" : "#131310",
          }}
        >
          {showPreview && project.previewUrl ? (
            <>
              <div className="absolute top-0 left-0 bg-[#131310]/50 w-full py-4 pr-4 flex justify-end border-b-2 z-10">
                <button
                  aria-label="Close project preview"
                  onClick={() => setShowPreview(false)}
                  className="ml-auto cursor-pointer"
                >
                  <X
                    size={16}
                    className="text-white group-hover:text-white/75 group-active:text-white/75 transition-[color] duration-200"
                  />
                </button>
              </div>
              <motion.img
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1 }}
                src={project.previewUrl}
                alt={`${project.name} preview`}
                className="h-auto sm:max-h-120 mx-auto border-x-2"
              />
            </>
          ) : (
            <>
              {/* Project header */}
              <div
                className="
              border-b
              border-[rgba(240,237,230,0.08)]
              px-6
              md:px-8
              py-5
              flex
              flex-col
              sm:flex-row
              sm:items-start
              sm:justify-between
              gap-4
            "
              >
                <div className="min-w-0">
                  <div
                    className="
                  flex
                  flex-wrap
                  items-center
                  gap-x-2
                  gap-y-1
                  text-sm
                  tracking-widest
                  uppercase
                  text-[#7A7A6A]
                  mb-2
                "
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    <span className="text-[#E9B44C]/70">{project.kind}</span>

                    <span className="text-[#7A7A6A]/30">/</span>

                    <span>{project.year}</span>
                  </div>

                  <div className="flex items-center gap-3">
                  <ProjectIcon projectId={project.id} size={44} />
                  <h3
                    className="text-[#F0EDE6] text-2xl"
                    style={{ fontFamily: "'DM Serif Display', serif" }}
                  >
                    {project.name}
                  </h3>
                  </div>

                  <p
                    className="text-[#7A7A6A] text-sm mt-0.5 max-w-2xl"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    {project.tagline}
                  </p>
                </div>

                <span
                  className={`
                text-sm
                tracking-widest
                uppercase
                px-3
                py-1
                border
                font-mono
                shrink-0
                ${statusStyles[project.status] || "text-[#7A7A6A]"}
                border-current/20
              `}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {project.status}
                </span>
              </div>

              {/* Case study */}
              <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                {[
                  {
                    label: "The Problem",
                    content: project.problem,
                  },
                  {
                    label: "My contribution",
                    content: project.motivation,
                  },
                  {
                    label: "Implementation",
                    content: project.lesson,
                  },
                  {
                    label: "Status and limits",
                    content: project.future,
                  },
                ].map(({ label, content }) => (
                  <div key={label}>
                    <p
                      className="
          text-[#E9B44C]/70
          text-sm
          tracking-widest
          uppercase
          mb-2
        "
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {label}
                    </p>

                    <p
                      className="text-[#F0EDE6]/75 text-base leading-relaxed"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {content}
                    </p>
                  </div>
                ))}

                {project.id === "academiq" && <p className="md:col-span-2 text-sm leading-relaxed text-[#F0EDE6]/75">Medusa is Academiq’s document-processing subsystem. <Link className="text-[#E9B44C] underline underline-offset-4" href="/projects?project=medusa">Read the Medusa engineering detail →</Link></p>}

                {project.id === "medusa" && <section aria-labelledby="medusa-testing-heading" className="md:col-span-2 border-t border-[#F0EDE6]/15 pt-6">
                  <h4 id="medusa-testing-heading" className="text-lg text-[#E9B44C]">How I tested it</h4>
                  <p className="mt-2 text-sm text-[#7A7A6A]">Local parser check · 14 November 2026</p>
                  <p className="mt-3 text-base leading-relaxed text-[#F0EDE6]/75">{medusaParserCheck.summary}</p>
                  <a className="inline-block mt-3 text-sm text-[#E9B44C] underline underline-offset-4" href={medusaParserCheck.sourceUrl} target="_blank" rel="noreferrer">Read the dated parser test record ↗</a>
                </section>}

                {project.reasonToAbandon && (
                  <div
                    className="
        md:col-span-2
        border-t
        border-[rgba(240,237,230,0.08)]
        pt-6
      "
                  >
                    <p
                      className="
          text-[#E9B44C]/70
          text-sm
          tracking-widest
          uppercase
          mb-2
        "
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      Why I Abandoned It
                    </p>

                    <p
                      className="text-[#F0EDE6]/75 text-base leading-relaxed max-w-4xl"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {project.reasonToAbandon}
                    </p>
                  </div>
                )}
              </div>

              {/* Public links */}
              {(project.repoUrl || project.liveUrl) && (
                <div
                  className="
                border-t
                border-[rgba(240,237,230,0.08)]
                px-6
                md:px-8
                py-4
                flex
                flex-wrap
                items-center
                gap-3
              "
                >
                  <span
                    className="
                  text-sm
                  tracking-widest
                  uppercase
                  text-[#7A7A6A]/60
                  mr-1
                "
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    Open
                  </span>

                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="
                    text-sm
                    tracking-widest
                    uppercase
                    px-3
                    py-1.5
                    border
                    border-[rgba(240,237,230,0.12)]
                    text-[#F0EDE6]/60
                    hover:text-[#F0EDE6]
                    hover:border-[rgba(240,237,230,0.28)]
                    transition-colors
                  "
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      Repository ↗
                    </a>
                  )}

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="
                    text-sm
                    tracking-widest
                    uppercase
                    px-3
                    py-1.5
                    border
                    border-[#E9B44C]/25
                    text-[#E9B44C]/80
                    hover:text-[#E9B44C]
                    hover:border-[#E9B44C]/50
                    bg-[#E9B44C]/3
                    transition-colors
                  "
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      Live ↗
                    </a>
                  )}

                  {project.previewUrl && (
                    <button
                      onClick={() => {
                        setShowPreview(true);
                      }}
                      className="
                    text-sm
                    tracking-widest
                    uppercase
                    px-3
                    py-1.5
                    border
                    border-[#E9B44C]/25
                    text-[#E9B44C]/80
                    hover:text-[#E9B44C]
                    hover:border-[#E9B44C]/50
                    bg-[#E9B44C]/3
                    transition-colors
                    cursor-pointer
                  "
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      Preview
                    </button>
                  )}
                </div>
              )}

              {/* Technologies */}
              <div
                className="
              border-t
              border-[rgba(240,237,230,0.08)]
              px-6
              md:px-8
              py-4
              flex
              flex-wrap
              gap-2
            "
              >
                {project.tech.map((technology) => (
                  <span
                    key={technology}
                    className="
                  text-sm
                  px-2
                  py-1
                  border
                  border-[rgba(240,237,230,0.1)]
                  text-[#7A7A6A]
                "
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {technology}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
