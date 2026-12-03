"use client";
import {useEffect,useState}from'react';
import FloatingWindow from '@/components/ui/FloatingWindow';
import {supabase}from'@/lib/supabase/client';

export async function receiptRequest(action:string,values:Record<string,string>={}){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)throw Error('Keep this browser session open to use email receipts.');
  const r=await fetch('/api/chat-mail',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...values})});
  if(r.status===404)return null;
  const result=await r.json();if(!r.ok)throw Error(result.error||'Email receipts are temporarily unavailable.');return result;
}
export default function EmailReceipt(){
  const [available,setAvailable]=useState(false),[open,setOpen]=useState(false);
  const [email,setEmail]=useState(''),[code,setCode]=useState(''),[consent,setConsent]=useState(false);
  const [verified,setVerified]=useState(false),[requested,setRequested]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  useEffect(()=>{let active=true;void receiptRequest('status').then(result=>{if(!active||!result)return;setAvailable(true);setEmail(result.email||'');setVerified(result.verified&&result.consent);}).catch(()=>{});return()=>{active=false};},[]);
  async function submit(action:'challenge'|'verify'|'disable'){
    setBusy(true);setNotice('');
    try{
      const result=await receiptRequest(action,{email,code});
      if(!result)throw Error('Email receipts are not enabled. Your chat still works.');
      if(action==='challenge'){setRequested(true);setNotice('Check your email for a six-digit code.');}
      else if(action==='disable'){setVerified(false);setRequested(false);setConsent(false);setNotice('Email receipts are off. Your conversation stays here.');}
      else if(result.verified){setVerified(true);setNotice('Email confirmed. When Ruben is offline, you can receive one acknowledgement per unread conversation. Replies stay in Devfolio.');}
      else setNotice('That code is incorrect, expired or already used. Request a new code after a minute.');
    }catch(e){setNotice(e instanceof Error?e.message:'Email receipts are unavailable.');}finally{setBusy(false);}
  }
  if(!available)return null;
  return <>
    <button type="button" onClick={()=>setOpen(true)} className="text-xs underline underline-offset-4 text-[#e9b44c] px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2">{verified?'Manage email receipt':'Email me an offline receipt'}</button>
    {open&&<FloatingWindow title="Email receipt" onClose={()=>setOpen(false)}><div className="flex flex-col gap-3 text-sm text-[#f0ede6]">
      <p className="text-xs leading-relaxed text-[#aaa998]">Optional: confirm your email for an acknowledgement from Ruben Caleb when he is offline. Replies stay in this browser’s Devfolio conversation. This does not sign you in or move your chat to another device.</p>
      {verified?<button type="button" disabled={busy} onClick={()=>void submit('disable')} className="border border-[#e9b44c] p-2">Turn off email receipts</button>:<>
        <label htmlFor="receipt-email">Email address</label>
        <input id="receipt-email" type="email" autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setRequested(false);setCode('')}} className="bg-[#1a1a17] border border-white/20 p-2 focus-visible:outline-2 focus-visible:outline-[#e9b44c]"/>
        <label className="flex gap-2 items-start text-xs leading-relaxed"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 accent-[#e9b44c]"/>Send me an email code and optional offline receipts for this conversation.</label>
        <button type="button" disabled={busy||!consent||!email.trim()} onClick={()=>void submit('challenge')} className="bg-[#e9b44c] text-[#0d0d0b] p-2 disabled:opacity-40">{busy?'Please wait…':requested?'Send a new code':'Email a confirmation code'}</button>
        {requested&&<><label htmlFor="receipt-code">Six-digit email code</label><input id="receipt-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} className="bg-[#1a1a17] border border-white/20 p-2"/><button type="button" disabled={busy||!consent||code.length!==6} onClick={()=>void submit('verify')} className="border border-[#e9b44c] p-2 disabled:opacity-40">Confirm email</button></>}
      </>}
      {notice&&<p role="status" className="text-xs leading-relaxed text-[#e9b44c]">{notice}</p>}
    </div></FloatingWindow>}
  </>;
}
