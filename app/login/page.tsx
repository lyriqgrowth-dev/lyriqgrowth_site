import AuthForm from '../shared-auth';
import {configured} from '../../lib/server/supabase';
import {chatGPTSignInPath} from '../chatgpt-auth';
export const metadata={title:'Entrar'};
export default function Login(){return <main className="section wrap auth-layout"><div><p className="eyebrow">GROWTH WORKSPACE</p><h1>Bem-vindo<br/><em>de volta.</em></h1><p className="page-lead">Entre para acompanhar orçamentos e projetos.</p></div>{configured()?<AuthForm mode="login"/>:<div className="auth-card"><h2>Acesso ao teste privado</h2><p>Use a mesma conta ChatGPT que abriu este site para acompanhar seus pedidos.</p><a className="button primary" href={chatGPTSignInPath('/workspace')} target="_top">Entrar com ChatGPT</a></div>}</main>}
