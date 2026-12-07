# API da versão de desenvolvimento

Base: mesmo domínio do frontend. JSON e sessão em cookies HttpOnly, Secure em produção, SameSite=Lax. Rotas de mutação verificam origem e limite de corpo; os RPCs no banco validam autoria e transições. Erros: `{ "error": "mensagem" }` e status HTTP correspondente. Não existem endpoints do Lyriq Core configurados.

| Rota | Métodos | Acesso | Resultado |
| --- | --- | --- | --- |
| `/api/catalog`, `/api/plans` | GET | Público | Catálogo/planos do banco, ou JSON oficial local quando desconectado |
| `/api/auth/login`, `/signup` | POST | Público | Supabase Auth; sessão quando confirmada |
| `/api/auth/recover`, `/reset` | POST | Público | Recuperação por e-mail e token do Supabase |
| `/api/auth/refresh`, `/logout` | POST | Sessão | Renova/encerra sessão |
| `/api/auth/me` | GET | Cliente | Identidade e papel |
| `/api/quotes` | GET/POST | Cliente | Lista; cria via `submit_growth_quote` |
| `/api/proposals` | GET/POST | Cliente/Admin | Lista; admin cria por RPC |
| `/api/proposals/:id` | POST | Dono | Aceita, recusa, pede alterações via RPC |
| `/api/projects`, `/api/tickets` | GET | Cliente | Lista isolada por RLS |
| `/api/tickets` | POST | Cliente | Abre chamado |
| `/api/admin/:resource` | GET | Admin | Orçamentos, catálogo, planos, leads, oportunidades, projetos, suporte, cobranças, despesas, auditoria |
| `/api/admin/:resource` | PATCH | Admin | Edição limitada de serviço, plano, estágio de orçamento ou chamado |

`POST /api/quotes` aceita contato, objetivos, descrição, `items:[{code,quantity}]` (1–40), orçamento disponível e preferências. **Não aceita preço ou desconto do navegador.** O banco consulta cada serviço, faz snapshot do preço e calcula separadamente implantação/mensalidade. `POST /api/proposals` aceita `quote_id`, escopo, entregáveis, cronograma, condições, valores, desconto aprovado, validade e `send_now`. `POST /api/proposals/:id` usa `decision` = `accepted`, `rejected` ou `changes_requested` e `note` para ajustes.

Não há endpoint de pagamento/webhook, upload privado, contratos ou integração Core. Consulte `PENDENCIAS.md`.
