import AuthForm from '../shared-auth';
import {configured} from '../../lib/server/supabase';
import Link from '@/components/native-link';
export const metadata={title:'Criar conta'};
export default function Signup(){return <main className="section wrap auth-layout"><div><p className="eyebrow">GROWTH WORKSPACE</p><h1>Comece por<br/><em>aqui.</em></h1><p className="page-lead">Acompanhe seus pedidos em uma área individual.</p></div>{configured()?<AuthForm mode="signup"/>:<div className="auth-card"><h2>Teste privado</h2><p>O acesso é feito pela conta ChatGPT usada para abrir o site; não há cadastro separado neste ambiente.</p><Link href="/workspace" className="button primary">Abrir meu workspace</Link></div>}</main>}
