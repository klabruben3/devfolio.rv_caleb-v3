import Image from "next/image";

const icons: Record<string, string> = {
  academiq: "/project-icons/academiq.png",
  northstar: "/project-icons/north-star.png",
  nullorigin: "/project-icons/null-origin-works.svg",
  devfolio: "/icon.png",
};

export default function ProjectIcon({ projectId, size = 36 }: { projectId: string; size?: number }) {
  const src = icons[projectId];
  if (!src) {
    return <span aria-hidden="true" className="shrink-0 border border-[#F0EDE6]/20 px-1.5 py-1 text-[10px] leading-tight text-[#F0EDE6]/60">No icon</span>;
  }
  return <span aria-hidden="true" className={projectId === "nullorigin" ? "works-icon-surface inline-flex shrink-0" : "inline-flex shrink-0"} style={{ width: size, height: size }}><Image data-project-icon={projectId} src={src} width={size} height={size} alt="" className="object-contain" style={{ width: "100%", height: "100%" }} /></span>;
}
