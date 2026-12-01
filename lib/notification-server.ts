import 'server-only';
import {createClient} from '@supabase/supabase-js';
import type {Alert, AlertStore, Delivery} from './chat-notify';
export function notificationDatabase() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)throw Error('Notification database is not configured');
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
export function alertStore():AlertStore {
  const db=notificationDatabase();
  async function rpc(name:string,args:Record<string,unknown>={}) {const {data,error}=await db.rpc(name,args);if(error)throw Error('Notification storage unavailable');return data;}
  return {
    claim:()=>rpc('devfolio_claim_alert'),
    prepare:(job:Alert,delivery:Delivery)=>rpc('devfolio_prepare_alert',{p_id:job.id,p_lease:job.lease,p_delivery:delivery}),
    finish:async(job,state,providerId)=>{await rpc('devfolio_finish_alert',{p_id:job.id,p_lease:job.lease,p_state:state,p_provider_id:providerId||null});},
  };
}
