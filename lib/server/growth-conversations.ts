import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../app/chatgpt-auth';
import {ApiError,configured} from './supabase';

export function isSpecialist(userId:string){return (process.env.GROWTH_SPECIALIST_USER_IDS||'').split(',').map(x=>x.trim()).filter(Boolean).includes(userId)}
export async function conversationAccess(quoteId:string){
  if(configured())throw new ApiError('Conversas no banco principal ainda não foram configuradas.',503);
  const user=await getChatGPTUser();
  if(!user)throw new ApiError('Entre com ChatGPT para acessar esta conversa.',401);
  const db=env.DB;if(!db)throw new ApiError('Banco indisponível.',503);
  const quote=await db.prepare('SELECT id,user_id,contact_name,description,status,created_at FROM growth_quotes WHERE id=?').bind(quoteId).first<{id:string;user_id:string;contact_name:string;description:string;status:string;created_at:string}>();
  if(!quote)throw new ApiError('Pedido não encontrado.',404);
  const assignment=await db.prepare('SELECT specialist_id FROM growth_quote_assignments WHERE quote_id=?').bind(quoteId).first<{specialist_id:string}>();
  const role=quote.user_id===user.userId?'client':isSpecialist(user.userId)&&assignment?.specialist_id===user.userId?'specialist':null;
  if(!role)throw new ApiError('Pedido não encontrado.',404);
  return {db,user,quote,assignment,role};
}
