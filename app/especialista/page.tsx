import Link from '@/components/native-link';
import {getChatGPTUser} from '../chatgpt-auth';
import {isSpecialist} from '../../lib/server/growth-conversations';
import {configured,requireAdmin} from '../../lib/server/supabase';
import SpecialistClient from './specialist-client';
export const dynamic='force-dynamic';export const metadata={title:'Atendimento Growth'};
export default async function SpecialistPage(){let authorized=false;if(configured()){try{await requireAdmin();authorized=true}catch{}}else{const user=await getChatGPTUser();authorized=Boolean(user&&isSpecialist(user.userId))}if(!authorized)return <main className="section wrap page-main"><p className="eyebrow">ATENDIMENTO LYRIQ GROWTH</p><h1>Acesso restrito.</h1><p className="page-lead">O painel de atendimento precisa de uma conta cadastrada como especialista.</p><Link href="/" className="button outline">Voltar ao site</Link></main>;return <main className="section wrap page-main"><p className="eyebrow">ATENDIMENTO LYRIQ GROWTH</p><h1>Conversas com<br/><em>clientes.</em></h1><p className="page-lead">Assuma pedidos sem especialista e responda na conversa vinculada ao orçamento.</p><SpecialistClient/></main>}
