import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {conversationAccess} from '../../../../lib/server/growth-conversations';
import {supabaseConversationAccess} from '../../../../lib/server/supabase-conversation';
import {configured,mutationGuard,resultError,ApiError,supabase} from '../../../../lib/server/supabase';
export const runtime='edge';
type Params={params:Promise<{id:string}>};
export async function GET(_req:NextRequest,{params}:Params){try{
  const id=z.string().uuid().parse((await params).id);
  if(configured()){
    const {token,quote,assignment}=await supabaseConversationAccess(id);
    const [messages,deliveries]=await Promise.all([
      supabase(`/rest/v1/growth_quote_messages?select=id,author_role,body,created_at&quote_id=eq.${id}&order=created_at.asc&limit=200`,{token}),
      supabase(`/rest/v1/growth_quote_deliveries?select=id,title,file_name,mime_type,size_bytes,status,created_at,reviewed_at&quote_id=eq.${id}&order=created_at.desc&limit=100`,{token})
    ]);
    return NextResponse.json({quote:{id:quote.id,description:quote.description,status:quote.status},assigned:Boolean(assignment),messages,deliveries},{headers:{'Cache-Control':'no-store'}});
  }
  const {db,quote,assignment}=await conversationAccess(id);
  const [messages,deliveries]=await Promise.all([
    db.prepare('SELECT id,author_role,body,created_at FROM growth_quote_messages WHERE quote_id=? ORDER BY created_at ASC LIMIT 200').bind(id).all(),
    db.prepare('SELECT id,title,file_name,mime_type,size_bytes,status,created_at,reviewed_at FROM growth_quote_deliveries WHERE quote_id=? ORDER BY created_at DESC LIMIT 100').bind(id).all()
  ]);
  return NextResponse.json({quote:{id:quote.id,description:quote.description,status:quote.status},assigned:Boolean(assignment),messages:messages.results,deliveries:deliveries.results},{headers:{'Cache-Control':'no-store'}});
}catch(e){return resultError(e)}}
export async function POST(req:NextRequest,{params}:Params){try{
  mutationGuard(req);
  const id=z.string().uuid().parse((await params).id);
  if(configured()){
    const {token,user,role}=await supabaseConversationAccess(id);
    const {body}=z.object({body:z.string().trim().min(1).max(2000)}).strict().parse(await req.json());
    const since=encodeURIComponent(new Date(Date.now()-3600000).toISOString());
    const recent=await supabase(`/rest/v1/growth_quote_messages?select=id&quote_id=eq.${id}&author_id=eq.${user.id}&created_at=gt.${since}&limit=30`,{token}) as unknown[];
    if(recent.length>=30)throw new ApiError('Limite de 30 mensagens por hora. Tente novamente depois.',429);
    await supabase('/rest/v1/growth_quote_messages',{method:'POST',token,body:{quote_id:id,author_id:user.id,author_role:role,body},prefer:'return=minimal'});
    return NextResponse.json({ok:true},{status:201});
  }
  const {db,user,role}=await conversationAccess(id);
  const {body}=z.object({body:z.string().trim().min(1).max(2000)}).strict().parse(await req.json());
  const recent=await db.prepare('SELECT COUNT(*) AS total FROM growth_quote_messages WHERE quote_id=? AND author_id=? AND created_at>?').bind(id,user.userId,new Date(Date.now()-3600000).toISOString()).first<{total:number}>();
  if((recent?.total||0)>=30)throw new ApiError('Limite de 30 mensagens por hora. Tente novamente depois.',429);
  const message={id:crypto.randomUUID(),quote_id:id,author_id:user.userId,author_role:role,body,created_at:new Date().toISOString()};
  await db.prepare('INSERT INTO growth_quote_messages (id,quote_id,author_id,author_role,body,created_at) VALUES (?,?,?,?,?,?)').bind(message.id,message.quote_id,message.author_id,message.author_role,message.body,message.created_at).run();
  return NextResponse.json({id:message.id},{status:201});
}catch(e){return resultError(e)}}
