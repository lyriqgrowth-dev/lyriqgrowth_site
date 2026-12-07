import AuthForm from '../shared-auth';
export const metadata={title:'Entrar'};
export default function Login(){return <main className="section wrap auth-layout"><div><p className="eyebrow">GROWTH WORKSPACE</p><h1>Bem-vindo<br/><em>de volta.</em></h1><p className="page-lead">Entre para acompanhar orçamentos, propostas e projetos.</p></div><AuthForm mode="login"/></main>}
