export type Delivery = {from:string;to:string[];subject:string;text:string};
export type Alert = {id:string;lease:string;message:string;created_at:string;delivery:Delivery|null};
export interface AlertStore {
  claim():Promise<Alert|null>;
  prepare(job:Alert,delivery:Delivery):Promise<Delivery|null>;
  finish(job:Alert,state:'sent'|'retry'|'blocked',providerId?:string):Promise<void>;
}
export type NotificationConfig = {enabled:boolean;from:string;to:string;inbox:string;apiKey:string};
export function notificationConfig(env:Record<string,string|undefined>):NotificationConfig|null {
  if(env.DEVFOLIO_CHAT_EMAIL_ENABLED!=='true')return null;
  const from=env.DEVFOLIO_NOTIFY_FROM||'',to=env.DEVFOLIO_NOTIFY_TO||'',inbox=env.DEVFOLIO_NOTIFY_INBOX_URL||'';
  if(!/^[^\s<>@,\r\n]+@[^\s<>@,\r\n]+\.[^\s<>@,\r\n]+$/.test(to)||!from||/[\r\n]/.test(from)||!env.RESEND_API_KEY)throw Error('Notification configuration incomplete');
  const url=new URL(inbox);
  if(!['https://klab.nullorigin.tech','https://devfolio-rv-caleb-v3.vercel.app'].includes(url.origin)||url.pathname!=='/'||url.search||url.hash!=='#inbox'||url.username||url.password)throw Error('Invalid inbox configuration');
  return {enabled:true,from,to,inbox:url.href,apiKey:env.RESEND_API_KEY};
}
// Plain text only. Visitor text never becomes HTML, a recipient, a header or a URL.
export function alertDelivery(job:Alert,config:NotificationConfig):Delivery {
  return {from:config.from,to:[config.to],subject:'New unread Devfolio conversation',text:'A visitor left an unread message in Devfolio.\n\n'+job.message.slice(0,4000)+'\n\nOpen your authenticated inbox: '+config.inbox+'\n\nReply in Devfolio. This email does not sign you in.'};
}
export async function runNotifications({store,config,send,now=Date.now}:{store:AlertStore;config:NotificationConfig|null;send:(delivery:Delivery,key:string)=>Promise<{ok:boolean;id?:string;status:number}>;now?:()=>number}) {
  if(!config)return {processed:0,sent:0,blocked:false};
  let processed=0,sent=0;
  // Bounded work; the durable store enforces a global hourly alert limit too.
  for(let n=0;n<5;n++) {
    const job=await store.claim();if(!job)break;processed++;
    if(now()-Date.parse(job.created_at)>=23*60*60*1000){await store.finish(job,'blocked');continue;}
    const delivery=await store.prepare(job,job.delivery||alertDelivery(job,config));if(!delivery)continue;
    try {
      const result=await send(delivery,'devfolio-unread/'+job.id);
      if(result.ok&&result.id){await store.finish(job,'sent',result.id);sent++;}
      else if(result.status===402){await store.finish(job,'blocked');return {processed,sent,blocked:true};}
      else await store.finish(job,result.status===429||result.status>=500?'retry':'blocked');
    }catch {await store.finish(job,'retry');}
  }
  return {processed,sent,blocked:false};
}
