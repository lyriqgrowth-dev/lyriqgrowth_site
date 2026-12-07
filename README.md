# Lyriq Growth Platform 2027

Código de desenvolvimento da plataforma comercial Lyriq Growth. **Não publicado em produção.** Visual em preto e verde da identidade original; catálogo oficial importado da planilha fornecida.

## Executar

Requisitos: Node.js 22.13+ e npm. Para operações persistentes, um projeto Supabase de testes (PostgreSQL/Auth) sob controle da Lyriq Growth.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abra `http://localhost:5173` (confira a porta exibida no terminal). Sem Supabase, catálogo, planos, busca, Advisor e simulação são navegáveis; cadastro, envio de orçamento e portal mostram indisponibilidade real, sem simular persistência.

Para preparar o banco, configure `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` **no ambiente do servidor** e aplique as migrations em ordem: `sql/001_platform.sql`, `sql/002_catalog_seed.sql`, `sql/003_quote_collaboration.sql`, `sql/004_plan_quotes.sql`. Configure em Supabase Auth a URL do site e o redirecionamento `/redefinir-senha`. Crie o primeiro administrador manualmente por uma conexão privilegiada após criar a conta: `UPDATE public.profiles SET role='admin' WHERE user_id='<UUID-DA-CONTA>';`. Mantenha esta ação sob controle operacional e auditoria. Jamais coloque secret key, service role ou senhas no repositório ou em variáveis `NEXT_PUBLIC_*`.

O Site privado usa D1 para pedidos, conversas e entregas até ativarmos `GROWTH_DATA_BACKEND=supabase`. O caminho Supabase usa Auth e PostgreSQL para pedidos, atribuições, mensagens e metadados das entregas; os arquivos privados continuam no bucket R2 do Site. As variáveis de conexão, sozinhas, não mudam o backend. Os pedidos de teste já criados com a identidade ChatGPT permanecem no D1 e não passam automaticamente para contas Supabase; uma migração de identidade e dados requer mapeamento explícito do proprietário. Teste cadastro, orçamento, conversa entre duas contas, upload e aprovação antes de trocar o backend.

Reimporte a planilha se ela mudar:

```bash
python3 -m pip install openpyxl
python3 scripts/import_catalog.py data/Lyriq_Growth_Tabela_2027.xlsx
```

A importação espera os 273 serviços e 13 planos do arquivo recebido; o seed é idempotente e **não sobrescreve** preços editados depois no banco. A planilha é uma proposta comercial a validar antes de publicação pública.

## Verificação local

```bash
npx tsc --noEmit
node --test tests/*.test.mjs
npm run build
```

## Estrutura

- `app/`: páginas, formulários, portal, painel e rotas HTTP.
- `data/`: cópia da planilha oficial, JSON derivado e condições comerciais.
- `sql/`: migrations Supabase/PostgreSQL versionadas. A 001 cria schema, políticas RLS e funções de negócio; a 002 importa catálogo e planos.
- `lib/server/`: comunicação com Supabase usando sessão do usuário; sem chave service role.
- `lib/shared/`: tipos, apresentação do catálogo e simulação.
- `docs/`: API, segurança, auditoria e pendências.

## Hospedagem

O projeto usa React/TypeScript com Next APIs executadas por Vinext/Cloudflare Workers no starter local. Para hospedar, crie um ambiente de testes, configure variáveis de ambiente no provedor, aplique migrations em banco de testes, configure Auth/callbacks e execute os testes de ponta a ponta. Configure `NEXT_PUBLIC_SITE_URL` com a URL exata do ambiente. Não reutilize banco nem credenciais de produção em homologação. A publicação de produção requer validação de preços, escopos, termos, identidade e fluxos transacionais.

Este pacote é um **avanço funcional progressivo**, não uma plataforma integralmente pronta para receber clientes: as dependências externas e módulos operacionais restantes estão em `docs/PENDENCIAS.md`.

## Site privado de teste

A versão hospedada no ChatGPT Sites usa a autenticação do próprio Site e um banco D1 provisionado pela plataforma para registrar orçamentos de teste de verdade, vinculados ao ID do visitante. `drizzle/0000_short_the_hand.sql` cria as tabelas de pedidos e itens. A versão futura com Supabase/PostgreSQL permanece separada; sua ativação substitui este backend de teste quando houver configuração e testes.

Uma cópia privada para homologação usa o Supabase: `https://lyriq-growth-supabase-homologacao.rogerioweymar.chatgpt.site`. Ela é independente do Site acima. O estado das migrations, verificações e pendências está em `docs/PENDENCIAS.md`.
