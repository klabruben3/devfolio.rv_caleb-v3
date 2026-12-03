export const OLD_PORTFOLIO='https://devfolio-rv-caleb-v3.vercel.app';
export const BRANDED_PORTFOLIO='https://klab.nullorigin.tech';
export function recoveryMessageAllowed(origin:string,source:unknown,popup:unknown,nonce:string,data:unknown){
  if(origin!==OLD_PORTFOLIO||!popup||source!==popup||!data||typeof data!=='object')return false;
  const value=data as Record<string,unknown>;
  return value.type==='devfolio-guest-recovery'&&value.nonce===nonce&&typeof value.access_token==='string'&&value.access_token.length<16000&&typeof value.refresh_token==='string'&&value.refresh_token.length<4000;
}
