const oldProductionHosts=new Set(['devfolio-rv-caleb-v3.vercel.app']);
const publicPaths=new Set(['/','/thinking','/timeline','/projects','/ideas','/technologies','/notebook']);
const publicQuery=new Set(['project','view','section','tag','utm_source','utm_medium','utm_campaign','utm_term','utm_content']);
export function legacyDestination(host:string,path:string,search:string,enabled:boolean,legacyChatApproved:boolean):string|null {
  if(!enabled||!legacyChatApproved||!oldProductionHosts.has(host)||!publicPaths.has(path))return null;
  const target=new URL('https://klab.nullorigin.tech');target.pathname=path;
  for(const [key,value]of new URLSearchParams(search))if(publicQuery.has(key)&&value.length<=500)target.searchParams.append(key,value);
  // Never let a browser inherit an old authentication fragment across origins.
  target.hash='portfolio';return target.href;
}
