import {createHmac} from 'node:crypto';

export function emailCodeHash(secret:string,userId:string,email:string,code:string) {
  return createHmac('sha256',secret).update(JSON.stringify([userId,email.toLowerCase().trim(),code])).digest('hex');
}
export type MailJob={id:string;lease:string;kind:'owner'|'ack';recipient:string;message:string;site?:string};
export function mailDelivery(job:MailJob,from:string,replyTo:string,site:string) {
  if(job.kind==='ack'&&job.site){
    if(!['https://klab.nullorigin.tech/','https://devfolio-rv-caleb-v3.vercel.app/'].includes(job.site))throw Error('Invalid conversation origin');
    site=job.site;
  }
  const text=job.kind==='ack'
    ? "Thanks for your message. I'm currently offline, but your message has been saved and I'll get back to you in Devfolio.\n\nReturn to your conversation using the same browser: "+site+"\n\nRuben Caleb\n\nThis is an automatic acknowledgement, not a personal reply. You can turn off email receipts in the conversation."
    : 'A visitor left an unread message in Devfolio.\n\n'+job.message.slice(0,4000)+'\n\nOpen your authenticated inbox: '+site+'#inbox\n\nReply in Devfolio. This email does not sign you in.';
  return {from,to:[job.recipient],reply_to:replyTo,subject:job.kind==='ack'?"I've received your Devfolio message — Ruben Caleb":'New unread Devfolio conversation',text};
}
