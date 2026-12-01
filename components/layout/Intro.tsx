import TypeFast from "../features/TypeFast";
import SignOut from "../ui/SignOut";
import MessageRuben from "../features/MessageRuben";
import Link from 'next/link';

export default function Intro() {
  return (
    <section className="flex flex-col justify-end pb-20 px-4 lg:px-8 relative overflow-hidden">
      <div className="max-w-5xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-8 h-px bg-[#E9B44C]/60" />
          <TypeFast
            className="text-[10px] tracking-widest uppercase text-[#E9B44C]/80"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
            delay={100}
            text="Founder. Full-stack software engineer. Builder."
          />
        </div>

        <h1
          className="leading-[0.92] tracking-tight text-[#F0EDE6] mb-8 lg:w-screen"
          style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: "clamp(3.5rem, 9vw, 9rem)",
          }}
        >
          Ruben<br />Caleb<SignOut />
          <span className="block mt-6 text-xl md:text-3xl leading-snug tracking-normal">Founder &amp; CEO of Null Origin</span>
        </h1>

        <div className="flex flex-col md:flex-row gap-8 md:gap-20 mt-12">
          <p
            className="text-[#F0EDE6]/60 text-base leading-relaxed max-w-sm"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            I’m a hands-on full-stack software engineer and the founder and CEO of Null Origin (Pty) Ltd. I build products including Academiq and North Star, from the interface to the systems underneath.
          </p>
          <div
            className="border border-[#E9B44C]/20 p-5 max-w-xs"
            style={{
              transform: "rotate(0.8deg)",
              fontFamily: "'Caveat', cursive",
            }}
          >
            <span className="text-[#E9B44C]/70 text-lg">
              &ldquo;Every project is a question I didn’t know how to ask yet.&rdquo;
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-10 flex flex-wrap gap-4 items-center"><MessageRuben /><Link className="underline underline-offset-4" href="/projects">Selected engineering work</Link><a className="underline underline-offset-4" href="https://nullorigin.tech/company">About Null Origin and its founder</a></div>
      <div className="relative z-10 mt-6 flex flex-wrap gap-5 text-sm" aria-label="Selected product work"><a className="underline underline-offset-4" href="https://academiq.studio/getstarted">Academiq — academic workspace</a><a className="underline underline-offset-4" href="https://northstar.nullorigin.tech/">North Star — visual workspace</a></div>
      <p className="relative z-10 mt-5 text-sm text-[#F0EDE6]/70">For a company project or service enquiry, <a className="underline underline-offset-4" href="https://nullorigin.tech/contact">contact Null Origin</a>.</p>
      <div
        className="absolute bottom-8 left-8 md:left-16 text-[#7A7A6A]/30"
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "8rem",
          fontWeight: 500,
          lineHeight: 1,
          letterSpacing: "-0.05em",
          userSelect: "none",
        }}
      >
        01
      </div>
    </section>
  );
}
