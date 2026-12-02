import Link from "next/link";
import { featuredProjects, projects } from "@/data";
import ProjectIcon from "../ui/ProjectIcon";

export default function FeaturedProjects() {
  return <section aria-labelledby="featured-projects-heading" className="mt-12 max-w-5xl border-t border-[#F0EDE6]/15 pt-8">
    <h2 id="featured-projects-heading" className="text-2xl mb-5" style={{ fontFamily: "'DM Serif Display', serif" }}>Featured projects</h2>
    <div className="grid lg:grid-cols-3 gap-5">
      {featuredProjects.map((featured) => {
        const project = projects.find((item) => item.id === featured.id)!;
        return <article key={project.id} className="border border-[#F0EDE6]/20 p-5 flex flex-col items-start">
          <div className="flex items-center gap-3 mb-4">
            <ProjectIcon projectId={project.id} size={44} />
            <h3 className="text-lg text-[#E9B44C]"><Link className="underline underline-offset-4" href={`/projects?project=${project.id}`}>{project.name}</Link></h3>
          </div>
          <p className="text-sm leading-relaxed text-[#F0EDE6]/80">{featured.problem}</p>
          <p className="mt-3 text-sm leading-relaxed text-[#F0EDE6]/65"><span className="text-[#F0EDE6]/90">My contribution: </span>{featured.contribution}</p>
          {project.id === "academiq" && <p className="mt-4 text-sm leading-relaxed text-[#F0EDE6]/75">Includes <Link className="underline underline-offset-4 text-[#E9B44C]" href="/projects?project=medusa">Medusa</Link>, its document-processing subsystem.</p>}
        </article>;
      })}
    </div>
  </section>;
}
