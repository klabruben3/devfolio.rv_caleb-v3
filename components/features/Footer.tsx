import Link from "next/link";
import MessageRuben from "./MessageRuben";

export default function Footer() {
  return <footer className="relative z-30 border-t border-[#F0EDE6]/15 px-4 sm:px-8 py-10">
    <div className="flex flex-col md:flex-row md:justify-between gap-8">
      <div><p className="text-lg">Ruben Caleb</p><p className="mt-2 text-sm text-[#F0EDE6]/70">Full-stack Software Engineer | Founder &amp; CEO, Null Origin</p><p className="mt-2 text-sm text-[#F0EDE6]/60">South Africa · Updated 2 December 2026</p>
        <nav aria-label="Professional profiles" className="mt-5 flex flex-wrap gap-5 text-base"><a className="underline" href="https://github.com/klabruben3">GitHub</a><a className="underline" href="https://www.linkedin.com/in/ruben-caleb-software-developer/">LinkedIn</a><Link className="underline" href="/#about">About Ruben</Link></nav>
      </div>
      <div className="flex flex-col items-start gap-4 md:pr-20"><a className="border border-[#E9B44C]/50 text-[#E9B44C] px-5 py-3" href="/cv/Ruben_Caleb_Software_Engineering_CV_Public.pdf" download>Download engineering CV (PDF)</a><MessageRuben /><a className="text-sm underline" href="https://nullorigin.tech/company">Null Origin company profile</a></div>
    </div>
  </footer>;
}
