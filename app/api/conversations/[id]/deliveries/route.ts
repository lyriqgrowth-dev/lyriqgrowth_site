import {NextRequest,NextResponse} from 'next/server';
import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {conversationAccess} from '../../../../../lib/server/growth-conversations';
import {supabaseConversationAccess} from '../../../../../lib/server/supabase-conversation';
import {ApiError,configured,resultError,sameOrigin,supabase} from '../../../../../lib/server/supabase';
export const runtime='edge';
const allowed=new Set(['application/pdf','image/png','image/jpeg','image/webp','text/plain','application/zip']);
export async function POST(req:NextRequest,{params}:{params:Promise<{id:string}>}){try{
  if(!sameOrigin(req))throw new ApiError('Origem não autorizada.',403);
  const contentLength=Number(req.headers.get('content-length')||0);
  if(contentLength>11_000_000)throw new ApiError('Arquivo acima de 10 MB.',413);
  const id=z.string().uuid().parse((await params).id);
  const useSupabase=configured();
  const access=useSupabase?await supabaseConversationAccess(id):await conversationAccess(id);
  const {role}=access;
  if(role!=='specialist')throw new ApiError('Somente o especialista atribuído pode enviar entregas.',403);
  if(!env.BUCKET)throw new ApiError('Armazenamento privado não configurado.',503);
  const form=await req.formData(),file=form.get('file'),title=z.string().trim().min(3).max(150).parse(form.get('title'));
  if(!(file instanceof File)||file.size===0||file.size>10_000_000||!allowed.has(file.type))throw new ApiError('Use um arquivo PDF, imagem, texto ou ZIP de até 10 MB.');
  const safeName=file.name.replace(/[\\/\r\n\x00-\x1f]/g,'_').slice(0,150);
  const key='quotes/'+id+'/'+crypto.randomUUID();
  await env.BUCKET.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}});
  const deliveryId=crypto.randomUUID();
  try{
    if(useSupabase){const {token,user}=access as Awaited<ReturnType<typeof supabaseConversationAccess>>;await supabase('/rest/v1/growth_quote_deliveries',{method:'POST',token,body:{id:deliveryId,quote_id:id,specialist_id:user.id,title,file_name:safeName,object_key:key,mime_type:file.type,size_bytes:file.size},prefer:'return=minimal'})}
    else{const {db,user}=access as Awaited<ReturnType<typeof conversationAccess>>;await db.prepare('INSERT INTO growth_quote_deliveries (id,quote_id,specialist_id,title,file_name,object_key,mime_type,size_bytes,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(deliveryId,id,user.userId,title,safeName,key,file.type,file.size,'review',new Date().toISOString()).run()}
  }
  catch(e){await env.BUCKET.delete(key);throw e}
  return NextResponse.json({id:deliveryId},{status:201});
}catch(e){return resultError(e)}}
