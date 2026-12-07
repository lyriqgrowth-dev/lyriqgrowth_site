'use client';
import {useMemo,useState} from 'react';
import Link from '@/components/native-link';
import {currency,sourceCatalog} from '../../lib/shared/catalog';

const goals=[
  {label:'Criar presença digital',categories:['Web','Branding','SEO']},
  {label:'Vender mais',categories:['Commerce','Ads','SEO']},
  {label:'Cuidar das redes sociais',categories:['Social','Content','Studio']},
  {label:'Criar uma identidade visual',categories:['Branding','Design','Studio']},
  {label:'Automatizar processos',categories:['AI','Software','Data']},
  {label:'Desenvolver um app ou sistema',categories:['Apps','Software','Security']},
];
const intentTerms:Record<string,string[]>={
  'Criar presença digital':['site institucional','site para','landing page','cardápio digital','portfólio','logotipo'],
  'Vender mais':['loja virtual','e-commerce','captura de leads','landing page','gestão instagram'],
  'Cuidar das redes sociais':['gestão instagram','planejamento mensal','calendário editorial','carrossel','vídeo'],
  'Criar uma identidade visual':['identidade completa','logotipo profissional','manual de marca','branding','embalagem'],
  'Automatizar processos':['automação','sistema','integração','dashboard'],
  'Desenvolver um app ou sistema':['aplicativo','sistema','dashboard','plataforma'],
};
const normalize=(value:string)=>value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');

export default function Advisor(){
  const [goal,setGoal]=useState('');
  const [segment,setSegment]=useState('');
  const [budget,setBudget]=useState('');
  const [deadline,setDeadline]=useState('');
  const [challenge,setChallenge]=useState('');
  const [result,setResult]=useState(false);
  const [picked,setPicked]=useState<string[]>([]);
  const chosen=goals.find(g=>g.label===goal);
  const recommended=useMemo(()=>{
    if(!chosen)return [];
    const ceiling=budget.trim()!==''?Math.round(Number(budget)*100):null;
    const tokens=normalize(segment+' '+challenge).split(/[^a-z0-9]+/).filter(x=>x.length>=5);
    const score=(s:typeof sourceCatalog[number])=>{
      const name=normalize(s.name),category=s.category_code||s.category;
      const intent=(intentTerms[goal]||[]).map(normalize);
      return intent.reduce((sum,term,index)=>sum+(name.includes(term)?14-index:0),0)
        +tokens.reduce((sum,token)=>sum+(name.includes(token)||name.includes(token.slice(0,-1))?12:0),0)
        +(ceiling!==null&&s.price_cents!==null&&s.price_cents<=ceiling?3:0)
        +(category===chosen.categories[0]?2:0);
    };
    const available=sourceCatalog.filter(s=>s.availability==='available'&&chosen.categories.includes(s.category_code||s.category));
    const sorted=[...available].sort((a,b)=>score(b)-score(a)||(a.price_cents??Infinity)-(b.price_cents??Infinity));
    const selected:typeof sorted=[];
    for(const category of chosen.categories){selected.push(...sorted.filter(s=>(s.category_code||s.category)===category).slice(0,category===chosen.categories[0]?4:2))}
    return selected.sort((a,b)=>score(b)-score(a)).slice(0,6);
  },[chosen,budget,segment,challenge,goal]);
  function toggle(code:string){setPicked(current=>current.includes(code)?current.filter(x=>x!==code):[...current,code])}
  const query=new URLSearchParams({servicos:picked.join(','),objetivo:goal,segmento:segment,orcamento:budget});
  return <div className="advisor-shell">
    <div className="advisor-intro"><span className="advisor-orbit" aria-hidden="true">G<span>×</span></span><div><p className="eyebrow">GROWTH ADVISOR / GUIA INTERATIVO</p><h2>Vamos encontrar seu<br/><em>ponto de partida.</em></h2><p>Escolha um objetivo e conte um pouco sobre o projeto. As sugestões vêm da tabela de serviços da Lyriq Growth.</p></div></div>
    <form className="advisor-form" onSubmit={e=>{e.preventDefault();setPicked([]);setResult(true);setTimeout(()=>document.getElementById('advisor-result')?.scrollIntoView({behavior:'smooth',block:'start'}),0)}}>
      <fieldset><legend><span>01</span> Qual é o foco agora?</legend><div className="advisor-choice-grid">{goals.map(g=><label key={g.label} className={'advisor-choice'+(goal===g.label?' selected':'')}><input type="radio" name="goal" required value={g.label} checked={goal===g.label} onChange={()=>{setGoal(g.label);setResult(false)}}/><span>{g.label}</span><b aria-hidden="true">→</b></label>)}</div></fieldset>
      <fieldset><legend><span>02</span> Conte o contexto</legend><div className="field-grid"><label>Seu tipo de negócio<input required value={segment} onChange={e=>setSegment(e.target.value)} placeholder="Ex.: restaurante, loja, startup" maxLength={100}/></label><label>Orçamento disponível (R$)<input type="number" min="0" step="1" value={budget} onChange={e=>setBudget(e.target.value)} placeholder="Opcional"/></label><label className="span-2">O que você quer resolver?<textarea required value={challenge} onChange={e=>setChallenge(e.target.value)} placeholder="Descreva a dificuldade ou o resultado esperado" maxLength={1000}/></label><label>Prazo desejado<input value={deadline} onChange={e=>setDeadline(e.target.value)} placeholder="Ex.: em três meses" maxLength={100}/></label></div></fieldset>
      <div className="advisor-form-end"><p>O Advisor usa regras do catálogo, sem IA externa conectada. Valores e condições finais exigem proposta comercial.</p><button className="button primary" type="submit">Ver caminhos possíveis <span aria-hidden="true">→</span></button></div>
    </form>
    {result&&chosen&&<section id="advisor-result" className="advisor-result" aria-live="polite"><div className="advisor-result-heading"><div><p className="eyebrow">RESULTADO / {segment.toUpperCase()}</p><h2>{recommended.length?'Uma seleção para':'Vamos conversar sobre'} <em>{goal.toLowerCase()}.</em></h2><p>{recommended.length?'Encontramos opções disponíveis nas divisões ':'Consultamos as divisões '}{chosen.categories.map(c=>'Growth '+c).join(', ')}. {budget?'Seu orçamento informado é '+currency(Math.round(Number(budget)*100))+'; ele será considerado na análise, sem prometer desconto.':'Você pode informar o orçamento na próxima etapa.'} {deadline&&'Prazo desejado: '+deadline+'.'}</p></div><button className="text-button" type="button" onClick={()=>{setResult(false);document.querySelector('.advisor-form')?.scrollIntoView({behavior:'smooth'})}}>Editar respostas</button></div>
      {recommended.length?<div className="advisor-recommendations">{recommended.map(s=><article key={s.code} className="advisor-service"><div className="advisor-service-top"><small>{s.code} · GROWTH {s.category_code||s.category}</small><span>{s.price_cents===null?'Sob consulta':'A partir de '+currency(s.price_cents)+' / '+s.billing_unit}</span></div><h3>{s.name}</h3><p>{s.summary||'Escopo definido conforme a necessidade do projeto.'}</p><div className="advisor-service-bottom"><Link href={'/servicos/'+s.code} className="text-link">Conhecer serviço →</Link><label><input type="checkbox" checked={picked.includes(s.code)} onChange={()=>toggle(s.code)}/> Incluir na seleção</label></div></article>)}</div>:<div className="empty">Ainda não há serviços disponíveis nessa área. A divisão está planejada; descreva o projeto para receber uma avaliação humana, sem promessa de prazo ou preço.</div>}
      <div className="advisor-next"><div><strong>{picked.length?picked.length+' '+(picked.length===1?'serviço selecionado':'serviços selecionados'):recommended.length?'Selecione os serviços que fazem sentido':'O próximo passo é uma análise humana'}</strong><p>{recommended.length?'O orçamento guarda os itens escolhidos e permite ajustar quantidades e escopo.':'Conte os detalhes à equipe para avaliar a viabilidade antes de qualquer promessa comercial.'}</p></div>{picked.length?<Link href={'/orcamento?'+query.toString()} className="button primary">Continuar para orçamento →</Link>:<Link href={recommended.length?'/catalogo':'/contato'} className="button outline">{recommended.length?'Explorar catálogo completo →':'Falar com a equipe →'}</Link>}</div><p className="minor-note">Para projetos fora dessas opções, <Link href="/contato" className="text-link">fale com a equipe</Link>. Nenhum serviço ou condição é criado automaticamente.</p>
    </section>}
  </div>;
}
