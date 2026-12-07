import Link from '@/components/native-link';
import {requireAdmin} from '../../lib/server/supabase';
import AdminConsole from './admin-console';
export const dynamic='force-dynamic';export const metadata={title:'Growth Admin'};
export default async function Admin(){try{await requireAdmin()}catch{return <main className="section wrap page-main"><p className="eyebrow">ACESSO INTERNO</p><h1>Growth Admin<span className="title-period">.</span></h1><p className="page-lead">Apenas contas com a função de administrador podem abrir este painel.</p><Link className="button primary" href="/login">Entrar</Link></main>}return <AdminConsole/>}
