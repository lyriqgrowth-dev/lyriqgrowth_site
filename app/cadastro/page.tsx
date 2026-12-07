import AuthForm from '../shared-auth';
export const metadata={title:'Criar conta'};
export default function Signup(){return <main className="section wrap auth-layout"><div><p className="eyebrow">GROWTH WORKSPACE</p><h1>Comece por<br/><em>aqui.</em></h1><p className="page-lead">Sua conta permite enviar orçamentos e acompanhar propostas com acesso individual.</p></div><AuthForm mode="signup"/></main>}
