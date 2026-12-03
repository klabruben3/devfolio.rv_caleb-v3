"use client";
import {useState}from'react';
import{OLD_PORTFOLIO,BRANDED_PORTFOLIO}from'@/lib/guest-recovery';
import{supabase}from'@/lib/supabase/client';
export default function RecoveryConsent(){
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  async function recover(){
    setBusy(true);setNotice('');
    try{
      const nonce=new URL(location.href).searchParams.get('nonce');
      if(location.origin!==OLD_PORTFOLIO||!window.opener||!nonce||!/^[0-9a-f-]{36}$/.test(nonce))throw Error('Start recovery from the branded portfolio.');
      const {data:{user},error}=await supabase.auth.getUser();
      if(error||!user||user.is_anonymous!==true)throw Error('No guest session is available in this browser. Owner sessions cannot be transferred.');
      const {data:visitor}=await supabase.from('visitors').select('chat_id').eq('auth_id',user.id).single();
      const {data:{session}}=await supabase.auth.getSession();
      if(!visitor||!session)throw Error('No saved guest conversation was found.');
      window.opener.postMessage({type:'devfolio-guest-recovery',nonce,access_token:session.access_token,refresh_token:session.refresh_token},BRANDED_PORTFOLIO);
      setNotice('Recovery sent to the branded portfolio. Check that window to confirm your conversation.');
    }catch(e){setNotice(e instanceof Error?e.message:'Recovery is unavailable. Your older chat remains here.');}finally{setBusy(false);}
  }
  return <main className="max-w-lg mx-auto px-6 py-12 space-y-5"><h1 className="text-2xl">Recover your Devfolio guest chat</h1><p>Continue your older portfolio conversation at klab.nullorigin.tech in this same browser. This shares your guest session only with that branded portfolio after you confirm.</p><p>Your saved messages stay in the same conversation. Owner sessions are excluded. If this browser has no older guest session, use the older portfolio to check it first.</p><button type="button" disabled={busy} onClick={()=>void recover()} className="bg-[#e9b44c] text-[#0d0d0b] p-3 disabled:opacity-50">{busy?'Checking…':'Continue my guest chat at KLAB'}</button>{notice&&<p role="status">{notice}</p>}<p><a href={OLD_PORTFOLIO} className="underline">Return to the older portfolio</a></p></main>;
}
