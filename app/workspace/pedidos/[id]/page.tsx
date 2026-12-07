import Link from '@/components/native-link';
import {conversationAccess} from '../../../../lib/server/growth-conversations';
import {configured} from '../../../../lib/server/supabase';
import {supabaseConversationAccess} from '../../../../lib/server/supabase-conversation';
import ConversationClient from './conversation-client';
export const dynamic='force-dynamic';
export const metadata={title:'Conversa do pedido'};
export default async function QuoteConversation({params}:{params:Promise<{id:string}>}){const {id}=await params;let role:'client'|'specialist';try{role=configured()?(await supabaseConversationAccess(id)).role as 'client'|'specialist':(await conversationAccess(id)).role as 'client'|'specialist'}catch{return <main className="section wrap page-main"><p className="eyebrow">GROWTH WORKSPACE</p><h1>Conversa indisponível.</h1><p>Entre com a conta vinculada a este pedido para acessá-lo.</p><Link href="/workspace" className="button outline">Voltar ao Workspace</Link></main>}
return <main className="section wrap page-main"><Link href={role==='specialist'?'/especialista':'/workspace'} className="text-link">← Voltar</Link><ConversationClient id={id} role={role}/></main>}
