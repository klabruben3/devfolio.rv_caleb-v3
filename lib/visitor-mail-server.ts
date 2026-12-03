import 'server-only';
import {createClient}from'@supabase/supabase-js';
import {mailDelivery,type MailJob}from'./visitor-mail';

export function mailClient(token?:string){
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    ...(token?{global:{headers:{Authorization:'Bearer '+token}}}:{})
  });
}
export async function mailRpc(action:string,payload:Record<string,unknown>={},token?:string){
  const {data,error}=await mailClient(token).rpc('devfolio_mail',{p_action:action,p_secret:process.env.DEVFOLIO_MAIL_SERVER_SECRET,p_payload:payload});
  if(error)throw Error('Mail storage unavailable');return data;
}
export function mailSettings(){
  const from=process.env.DEVFOLIO_MAIL_FROM,replyTo=process.env.DEVFOLIO_MAIL_REPLY_TO,site=process.env.DEVFOLIO_MAIL_SITE_URL;
  if(!from||!replyTo||/[\r\n]/.test(from+replyTo)||!process.env.RESEND_API_KEY||!process.env.DEVFOLIO_MAIL_SERVER_SECRET||
    !['https://devfolio-rv-caleb-v3.vercel.app/','https://klab.nullorigin.tech/'].includes(site||''))throw Error('Mail configuration incomplete');
  return {from,replyTo,site:site!};
}
export async function sendMail(delivery:Record<string,unknown>,idempotencyKey:string){
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':idempotencyKey},body:JSON.stringify(delivery),signal:AbortSignal.timeout(15000)});
  const body=await r.json().catch(()=>({}));return{ok:r.ok&&typeof body.id==='string',id:body.id as string|undefined,status:r.status};
}
export async function flushMail(limit=2){
  const settings=mailSettings();let sent=0,processed=0;
  for(let n=0;n<Math.min(limit,5);n++){
    const job:MailJob|null=await mailRpc('claim');if(!job)break;processed++;
    let result:{ok:boolean;id?:string;status:number};
    try{result=await sendMail(mailDelivery(job,settings.from,settings.replyTo,settings.site),'devfolio-mail/'+job.id)}catch{result={ok:false,status:503}}
    await mailRpc('finish',{id:job.id,lease:job.lease,state:result.ok?'sent':result.status===429||result.status>=500?'pending':'blocked',provider_id:result.id||null});
    if(result.ok)sent++;if(result.status===402)break;
  }
  return{processed,sent};
}
