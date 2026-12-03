import SignOut from "../ui/SignOut";
import MessageRuben from "../features/MessageRuben";
import Link from "next/link";
import FeaturedProjects from "../features/FeaturedProjects";

export default function Intro() {
  return (
    <section className="px-4 lg:px-8 pb-16 relative z-30">
      <p className="text-sm tracking-widest uppercase text-[#E9B44C] mb-7">South Africa</p>
      <h1 className="relative w-fit leading-[0.95] tracking-tight text-[#F0EDE6]" style={{fontFamily: "'DM Serif Display', serif", fontSize: "clamp(4rem, 9vw, 8.5rem)"}}>Ruben<br />Caleb<SignOut /></h1>
      <p className="mt-7 max-w-4xl text-xl md:text-3xl leading-snug">Full-stack Software Engineer <span className="text-[#E9B44C]">| Founder &amp; CEO, Null Origin</span></p>
      <p className="mt-6 text-base md:text-lg text-[#F0EDE6]/75 leading-relaxed max-w-2xl">I turn scattered information and complex workflows into practical software: academic planning, document processing, authenticated workspaces and grounded AI integration.</p>
      <div className="mt-8 flex flex-wrap gap-4 items-center">
        <a className="bg-[#E9B44C] text-[#0D0D0B] px-5 py-3 font-medium" href="/cv/Ruben_Caleb_Software_Engineering_CV_Public.pdf" download>Download engineering CV (PDF)</a>
        <MessageRuben /><Link className="underline underline-offset-4 px-1 py-3" href="/projects">Explore the engineering</Link>
      </div>
      <section aria-labelledby="work-together" className="mt-12 max-w-5xl">
        <h2 id="work-together" className="text-2xl mb-5" style={{fontFamily: "'DM Serif Display', serif"}}>Two ways to work together</h2>
        <div className="grid md:grid-cols-2 gap-5">
          <div className="border border-[#F0EDE6]/20 p-5">
            <h3 className="text-lg text-[#E9B44C]">Hire Ruben as a software engineer</h3>
            <p className="mt-3 text-[#F0EDE6]/75 leading-relaxed">My CV and projects show my hands-on work across data workflows, document processing and practical AI integration. This is my personal engineering portfolio.</p>
            <a className="inline-block mt-4 underline underline-offset-4" href="/cv/Ruben_Caleb_Software_Engineering_CV_Public.pdf" download>Read my engineering CV (PDF)</a>
          </div>
          <div className="border border-[#F0EDE6]/20 p-5">
            <h3 className="text-lg text-[#E9B44C]">Engage Null Origin for a defined project</h3>
            <p className="mt-3 text-[#F0EDE6]/75 leading-relaxed">For external delivery, we can scope one workflow, prototype with sample data and agree on acceptance checks. Custom integration work is scoped and quoted separately.</p>
            <div className="mt-4 flex flex-wrap gap-4"><a className="underline underline-offset-4" href="https://nullorigin.tech/services">Explore engineering services</a><a className="underline underline-offset-4" href="https://nullorigin.tech/contact">Enquire about a project</a></div>
          </div>
        </div>
      </section>
      <FeaturedProjects />
      <div id="about" className="mt-16 border-t border-[#F0EDE6]/15 pt-8 grid md:grid-cols-[1fr_2fr] gap-6 max-w-5xl">
        <h2 className="text-3xl" style={{fontFamily: "'DM Serif Display', serif"}}>About the work</h2>
        <div className="space-y-4 text-base leading-relaxed text-[#F0EDE6]/75">
          <p>I work across TypeScript, React and Next.js, Python/FastAPI and PostgreSQL. Academiq and its Medusa subsystem bring together data modeling, deterministic calculations, document evidence and reviewable AI outputs.</p>
          <p>Since October 2026, I have also led Null Origin as Founder &amp; CEO, taking responsibility for priorities, engineering review, QA and releases. My personal projects and earlier work remain distinct from company client work.</p>
          <p>I use AI-assisted development to move from requirements to implementation, then review generated changes, schemas and permissions, investigate failures and check regression cases. I describe restricted trials and unfinished integrations as such.</p>
          <p>North-West University — BSc Computer Science and Mathematics studies. Estimated completion: 2028–2029.</p>
        </div>
      </div>
      <p className="mt-9 text-sm text-[#F0EDE6]/60">Updated 3 December 2026 · <Link className="underline" href="/projects">Project status and contribution details</Link></p>
    </section>
  );
}
