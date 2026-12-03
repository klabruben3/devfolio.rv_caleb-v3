"use client";
import {useEffect,useRef,useState,useSyncExternalStore}from'react';
import {supabase}from'@/lib/supabase/client';
import {createClient}from'@supabase/supabase-js';
import {OLD_PORTFOLIO,BRANDED_PORTFOLIO,recoveryMessageAllowed}from'@/lib/guest-recovery';
const subscribe=()=>()=>{};
export default function RecoverGuest({onRecovered}:{onRecovered:()=>Promise<void>}){
  const branded=useSyncExternalStore(subscribe,()=>location.origin===BRANDED_PORTFOLIO,()=>false);
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const dispose=useRef<(()=>void)|null>(null);
  const active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;dispose.current?.()};},[]);
  async function recover(){
    if(busy)return;setNotice('');
    const {data:{session}}=await supabase.auth.getSession();
    if(session){setNotice('This browser already has a Devfolio session. Open the older portfolio to use its chat; recovery will not replace this session.');return;}
    const nonce=crypto.randomUUID();
    const popup=window.open(OLD_PORTFOLIO+'/recover-guest?nonce='+encodeURIComponent(nonce),'devfolio-guest-recovery','popup,width=470,height=600');
    if(!popup){setNotice('Allow this recovery popup, or return to your chat on the older portfolio.');return;}
    setBusy(true);setNotice('Confirm recovery in the older portfolio window.');
    const finish=()=>{window.removeEventListener('message',receive);clearTimeout(timer);setBusy(false);dispose.current=null};
    const receive=(event:MessageEvent)=>{
      if(!recoveryMessageAllowed(event.origin,event.source,popup,nonce,event.data))return;
      finish();
      void(async()=>{
        const current=await supabase.auth.getSession();if(current.data.session)throw Error('An existing session was found. Recovery did not replace it.');
        // Validate in memory before changing this browser's stored identity. Never
        // revoke the older session when a transfer check fails.
        const check=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'devfolio-recovery-check-'+nonce}});
        const {data,error}=await check.auth.setSession({access_token:event.data.access_token,refresh_token:event.data.refresh_token});
        if(error||!data.user||data.user.is_anonymous!==true||!data.session)throw Error('Only guest chats can be recovered.');
        const {data:visitor,error:visitorError}=await check.from('visitors').select('chat_id').eq('auth_id',data.user.id).single();
        if(visitorError||!visitor)throw Error('No saved guest conversation was found. Your older session is unchanged.');
        if(!active.current)return;
        const latest=await supabase.auth.getSession();if(latest.data.session)throw Error('An existing session was found. Recovery did not replace it.');
        const saved=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
        if(saved.error)throw Error('Could not finish recovery. Your older chat remains available.');
        popup.close();await onRecovered();
      })().catch(e=>setNotice(e instanceof Error?e.message:'Recovery failed. Your older chat remains available.'));
    };
    const timer=setTimeout(()=>{finish();setNotice('Recovery expired. You can try again; your older chat remains available.');},120000);
    window.addEventListener('message',receive);dispose.current=finish;
  }
  if(!branded)return null;
  return <div className="text-xs mb-4 text-[#aaa998] leading-relaxed"><button type="button" disabled={busy} onClick={()=>void recover()} className="underline text-[#e9b44c] underline-offset-4 disabled:opacity-50">Recover a chat from the older portfolio</button>{notice&&<p role="status" className="mt-2">{notice} <a href={OLD_PORTFOLIO} target="_blank" rel="noopener noreferrer" className="underline">Open older portfolio</a></p>}</div>;
}
