export type PricedService = {code:string;price_cents:number|null;billing_unit:string;availability:string};
export type Line = {code:string;quantity:number};
export function simulate(items:Line[], catalog:PricedService[]) {
  if(items.length===0||items.length>40) throw new Error('Selecione de 1 a 40 serviços.');
  const seen=new Set<string>(); let oneTime=0, monthly=0, custom=false;
  const lines=items.map(item=>{
    if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>1000||seen.has(item.code)) throw new Error('Quantidade ou seleção inválida.');
    seen.add(item.code);
    const service=catalog.find(s=>s.code===item.code);
    if(!service||service.availability==='unavailable') throw new Error('Serviço indisponível.');
    const total=service.availability==='available'&&service.price_cents!==null?service.price_cents*item.quantity:null;
    if(total===null) custom=true; else if(service.billing_unit==='mês') monthly+=total; else oneTime+=total;
    return {...item,unit_cents:total===null?null:service.price_cents,total_cents:total,billing_unit:service.billing_unit};
  });
  return {lines,one_time_cents:oneTime,monthly_cents:monthly,has_consultation:custom};
}
