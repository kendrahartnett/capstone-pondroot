import 'server-only';
import {contactNotificationConfigured} from '../../../../lib/rn5-release';
import {processNextContactNotification} from '../../../../lib/contact-notification';
export const runtime='nodejs';
async function handle(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`)return Response.json({error:'Unauthorized'},{status:401});
 if(!contactNotificationConfigured(process.env))return Response.json({error:'Not configured'},{status:503});
 try{const result=await processNextContactNotification(request.url,process.env);return Response.json(result,{status:result.processed&&!result.delivered?503:200});
 }catch{return Response.json({error:'Notification processing unavailable'},{status:503});}
}
export const GET=handle;
export const POST=handle;
