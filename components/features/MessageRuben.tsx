'use client';
export default function MessageRuben() {
  return <button type="button" className="border border-[#E9B44C]/50 px-5 py-3 text-sm text-[#E9B44C] focus-visible:outline-2 focus-visible:outline-offset-4" onClick={() => window.dispatchEvent(new Event('devfolio:message-ruben'))}>Message Ruben</button>;
}
