import FloatingWindow from "@/components/ui/FloatingWindow";
export default function MyContactDetails({onCancel}:{onCancel:()=>void}) {
  return <FloatingWindow title="Contact Ruben" onClose={onCancel}><div className="space-y-5 text-base leading-relaxed"><p>Use this portfolio’s conversation window to message Ruben. Your replies stay in Devfolio.</p><a className="block underline" href="https://www.linkedin.com/in/ruben-caleb-software-developer/">Ruben on LinkedIn</a><a className="block underline" href="https://github.com/klabruben3">Ruben on GitHub</a><button className="border px-4 py-3" onClick={onCancel}>Back to conversation</button></div></FloatingWindow>;
}
