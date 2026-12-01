/* eslint-disable @typescript-eslint/no-require-imports -- This Node-only review build uses the CommonJS CLI API. */
const {spawnSync}=require('node:child_process');
const result=spawnSync(process.execPath,[require.resolve('next/dist/bin/next'),'build','--webpack'],{stdio:'inherit',windowsHide:true,env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'https://devfolio-review.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'isolated-review-no-live-access',DEVFOLIO_CHAT_EMAIL_ENABLED:'false',KLAB_REDIRECT_ENABLED:'false'}});
process.exit(result.status??1);
