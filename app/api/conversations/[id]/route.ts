import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {conversationAccess} from '../../../../lib/server/growth-conversations';
import {mutationGuard,resultError,ApiError} from '../../../../lib/server/supabase';
export const runtime='edge';
type Params={params:Promise<{id:string}>};
export async function GET(_req:NextRequest,{params}:Params){try{
  const id=z.string().uuid().parse((await params).id);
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
  const {db,user,role}=await conversationAccess(id);
  const {body}=z.object({body:z.string().trim().min(1).max(2000)}).strict().parse(await req.json());
  const recent=await db.prepare('SELECT COUNT(*) AS total FROM growth_quote_messages WHERE quote_id=? AND author_id=? AND created_at>?').bind(id,user.userId,new Date(Date.now()-3600000).toISOString()).first<{total:number}>();
  if((recent?.total||0)>=30)throw new ApiError('Limite de 30 mensagens por hora. Tente novamente depois.',429);
  const message={id:crypto.randomUUID(),quote_id:id,author_id:user.userId,author_role:role,body,created_at:new Date().toISOString()};
  await db.prepare('INSERT INTO growth_quote_messages (id,quote_id,author_id,author_role,body,created_at) VALUES (?,?,?,?,?,?)').bind(message.id,message.quote_id,message.author_id,message.author_role,message.body,message.created_at).run();
  return NextResponse.json({id:message.id},{status:201});
}catch(e){return resultError(e)}}
