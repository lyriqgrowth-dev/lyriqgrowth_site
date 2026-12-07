# Auditoria inicial e decisões

O site anterior disponível era um HTML único (`growth-original/lyriq-growth-site.html`, fora deste pacote), com imagens embutidas e cerca de 2 MB. O outro arquivo local era uma vitrine de catálogo reduzido. O código do domínio em produção não estava conectado ao workspace; este projeto é um **novo código-base de desenvolvimento**, não uma alteração aplicada ao domínio existente.

A interface anterior não possuía persistência comercial, autenticação, isolamento de clientes ou proposta versionada. O formulário anterior abria composição de e-mail e não gerava número rastreável. A nova arquitetura separa páginas públicas, API server-side, regras de negócio no PostgreSQL e RLS. Conceitos visuais legados são reaproveitados e identificados claramente como fictícios; não são apresentados como clientes. A marca e o estilo foram mantidos na direção preto/grafite/prata. Nenhuma funcionalidade do domínio existente foi removida ou publicada.

## Fonte dos dados

A planilha `data/Lyriq_Growth_Tabela_2027.xlsx` contém 273 serviços, 17 divisões e 13 planos. Código, nome, preço inicial, cobrança e fase foram importados sem substituição por catálogo demonstrativo. Descrições detalhadas, prazos e entregáveis não constam da planilha; os campos estão vazios no banco, aguardando cadastro comercial. Serviços em expansão/fase futura permanecem `planned`, e o simulador não projeta seu preço como se fossem disponíveis. Os preços da planilha precisam de validação comercial e de capacidade antes de divulgação pública.
