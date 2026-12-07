import {NextRequest,NextResponse} from 'next/server';
import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {conversationAccess} from '../../../../../../lib/server/growth-conversations';
import {supabaseConversationAccess} from '../../../../../../lib/server/supabase-conversation';
import {ApiError,configured,mutationGuard,resultError,supabase} from '../../../../../../lib/server/supabase';
export const runtime='edge';
type Params={params:Promise<{id:string;deliveryId:string}>};
async function record(params:Params['params']){
  const {id,deliveryId}=await params;
  if(configured()){
    const access=await supabaseConversationAccess(z.string().uuid().parse(id));
    const items=await supabase(`/rest/v1/growth_quote_deliveries?select=id,quote_id,file_name,object_key,mime_type,status&id=eq.${z.string().uuid().parse(deliveryId)}&quote_id=eq.${id}&limit=1`,{token:access.token}) as {id:string;quote_id:string;file_name:string;object_key:string;mime_type:string;status:string}[];
    if(!items[0])throw new ApiError('Entrega não encontrada.',404);
    return {...access,delivery:items[0],backend:'supabase' as const};
  }
  const access=await conversationAccess(z.string().uuid().parse(id));
  const delivery=await access.db.prepare('SELECT id,quote_id,file_name,object_key,mime_type,status FROM growth_quote_deliveries WHERE id=? AND quote_id=?').bind(z.string().uuid().parse(deliveryId),id).first<{id:string;quote_id:string;file_name:string;object_key:string;mime_type:string;status:string}>();
  if(!delivery)throw new ApiError('Entrega não encontrada.',404);
  return {...access,delivery,backend:'d1' as const};
}
export async function GET(_req:NextRequest,{params}:Params){try{
  const {delivery}=await record(params);
  if(!env.BUCKET)throw new ApiError('Armazenamento indisponível.',503);
  const object=await env.BUCKET.get(delivery.object_key);
  if(!object)throw new ApiError('Arquivo indisponível.',404);
  return new Response(object.body,{headers:{'Content-Type':delivery.mime_type,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(delivery.file_name),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}catch(e){return resultError(e)}}
export async function PATCH(req:NextRequest,{params}:Params){try{
  mutationGuard(req);
  const access=await record(params);const {role,delivery}=access;
  if(role!=='client')throw new ApiError('Somente o cliente pode avaliar a entrega.',403);
  const {status}=z.object({status:z.enum(['approved','revision'])}).strict().parse(await req.json());
  if(delivery.status!=='review')throw new ApiError('Esta entrega já foi avaliada.',409);
  if(access.backend==='supabase'){
    await supabase('/rest/v1/rpc/review_growth_delivery',{method:'POST',token:access.token,body:{target:delivery.id,decision:status}});
    return NextResponse.json({ok:true});
  }
  const {db}=access;
  const result=await db.prepare("UPDATE growth_quote_deliveries SET status=?,reviewed_at=? WHERE id=? AND quote_id=? AND status='review'").bind(status,new Date().toISOString(),delivery.id,delivery.quote_id).run();
  if(!result.meta.changes)throw new ApiError('Entrega já avaliada.',409);
  return NextResponse.json({ok:true});
}catch(e){return resultError(e)}}
