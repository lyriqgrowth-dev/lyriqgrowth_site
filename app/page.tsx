import Link from '@/components/native-link';
import {divisions} from '../lib/shared/catalog';
import './home.css';

const directions=[
  {number:'01',title:'Presença digital',description:'Sites, landing pages e experiências web.',category:'Web'},
  {number:'02',title:'Marca & design',description:'Identidade visual e direção criativa.',category:'Branding'},
  {number:'03',title:'Conteúdo & social',description:'Comunicação para manter a marca em movimento.',category:'Social'},
  {number:'04',title:'Tecnologia & sistemas',description:'Soluções digitais para novos processos.',category:'Software'},
];
const journey=[
  {number:'01',title:'Entendemos',description:'Você conta o objetivo, o contexto e o orçamento.'},
  {number:'02',title:'Desenhamos',description:'Selecionamos serviços e definimos o escopo.'},
  {number:'03',title:'Propomos',description:'Você recebe valores, prazo e condições para avaliar.'},
  {number:'04',title:'Construímos',description:'O projeto aprovado segue para execução e entregas.'},
];
export default function Home(){return <main className="lg-home">
  <section className="lg-hero">
    <div className="wrap lg-hero-inner">
      <div className="lg-hero-copy">
        <p className="lg-kicker"><span className="lg-kicker-line"/> LYRIQ GROWTH — TECHNOLOGY. CREATIVITY. GROWTH.</p>
        <h1>Ideias que se tornam <em>experiências digitais.</em></h1>
        <p className="lg-hero-lead">Desenvolvimento, design e crescimento digital para empresas que querem ir além do próximo passo.</p>
        <div className="lg-hero-actions"><Link href="/advisor" className="lg-action lg-action-primary">Encontre sua solução <span aria-hidden="true">→</span></Link><Link href="/catalogo" className="lg-action lg-action-text">Explore os serviços <span aria-hidden="true">→</span></Link></div>
      </div>
      <div className="lg-hero-mark" aria-hidden="true"><img src="/growth-logo.png" alt="" width="820" height="820"/></div>
      <div className="lg-hero-foot"><span>UMA DIVISÃO LYRIQ</span><Link href="/orcamento">Solicitar orçamento <span aria-hidden="true">→</span></Link></div>
    </div>
  </section>
  <section className="lg-section lg-directions wrap" id="solucoes"><div className="lg-section-intro"><p className="lg-kicker">01 / O QUE FAZEMOS</p><h2>Uma ideia.<br/><em>Muitas possibilidades.</em></h2><p>Comece pelo desafio que precisa resolver. O catálogo mostra a disponibilidade e o preço inicial de cada serviço.</p></div><div className="lg-direction-list">{directions.map(d=><Link className="lg-direction" href={'/catalogo?categoria='+d.category} key={d.number}><span className="lg-direction-number">{d.number}</span><strong>{d.title}</strong><span className="lg-direction-description">{d.description}</span><span className="lg-direction-arrow" aria-hidden="true">→</span></Link>)}</div><Link className="lg-inline-link" href="/catalogo">Ver catálogo completo <span aria-hidden="true">→</span></Link></section>
  <section className="lg-advisor"><div className="wrap lg-advisor-inner"><div><p className="lg-kicker">GROWTH ADVISOR</p><h2>Seu desafio é o<br/><em>nosso ponto de partida.</em></h2><p>Conte o que precisa. Um guia baseado no catálogo real sugere caminhos possíveis e ajuda a montar uma solicitação de orçamento.</p><Link className="lg-action lg-action-primary" href="/advisor">Descobrir por onde começar <span aria-hidden="true">→</span></Link></div><div className="lg-advisor-side" aria-label="Etapas do Growth Advisor"><span>01 &nbsp; SEU OBJETIVO</span><span>02 &nbsp; SEU CONTEXTO</span><span>03 &nbsp; SUA SELEÇÃO</span></div></div></section>
  <section className="lg-section wrap lg-expertise"><div className="lg-section-intro"><p className="lg-kicker">02 / EXPERTISE</p><h2>Disciplinas que<br/><em>se conectam.</em></h2><p>Da presença online à tecnologia aplicada. Explore cada divisão da Lyriq Growth.</p></div><div className="lg-expertise-list">{divisions.map((d,i)=><Link key={d} href={'/catalogo?categoria='+d}><span>{String(i+1).padStart(2,'0')}</span><strong>Growth {d}</strong><b aria-hidden="true">→</b></Link>)}</div></section>
  <section className="lg-section lg-journey"><div className="wrap"><div className="lg-section-intro"><p className="lg-kicker">03 / COMO TRABALHAMOS</p><h2>Clareza do início<br/><em>à entrega.</em></h2></div><div className="lg-journey-list">{journey.map(step=><div key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.description}</p></div>)}</div></div></section>
  <section className="lg-section wrap lg-next"><div><p className="lg-kicker">PLANOS & CONTINUIDADE</p><h2>Uma parceria que<br/><em>acompanha o negócio.</em></h2></div><div><p>Compare os planos comerciais de social media, manutenção e pacotes empresariais. Os valores são referências e o escopo final é definido em proposta.</p><Link className="lg-inline-link" href="/planos">Conhecer os planos <span aria-hidden="true">→</span></Link><Link className="lg-inline-link" href="/portfolio">Ver portfólio <span aria-hidden="true">→</span></Link></div></section>
  <section className="lg-finale"><div className="wrap"><p className="lg-kicker">VAMOS CONVERSAR</p><h2>O próximo projeto<br/><em>começa aqui.</em></h2><div><p>Escolha os serviços, explique o que imagina e informe quanto pretende investir.</p><Link href="/orcamento" className="lg-action lg-action-primary">Solicitar orçamento <span aria-hidden="true">→</span></Link></div></div></section>
</main>}
