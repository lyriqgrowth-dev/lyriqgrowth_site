import {ApiError,requireUser,supabase} from './supabase';

type Quote={id:string;user_id:string;contact_name:string;description:string;status:string;created_at:string};
type Assignment={specialist_id:string};

export async function supabaseConversationAccess(id:string){
  const {token,user}=await requireUser();
  const quotes=await supabase(`/rest/v1/quotes?select=id,user_id,contact_name,description,status,created_at&id=eq.${encodeURIComponent(id)}&limit=1`,{token}) as Quote[];
  const quote=quotes[0];if(!quote)throw new ApiError('Pedido não encontrado.',404);
  const assignments=await supabase(`/rest/v1/growth_quote_assignments?select=specialist_id&quote_id=eq.${encodeURIComponent(id)}&limit=1`,{token}) as Assignment[];
  const assignment=assignments[0]||null;
  const role=quote.user_id===user.id?'client':assignment?.specialist_id===user.id?'specialist':null;
  if(!role)throw new ApiError('Pedido não encontrado.',404);
  return {token,user,quote,assignment,role};
}
