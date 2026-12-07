# Relatório de verificação local

Executados nesta entrega:

- `npx tsc --noEmit`: passou.
- `node --test tests/catalog.test.mjs`: 5 testes passaram (contagem e unicidade dos registros, preços, implantação/mensalidade, disponibilidade e erros de seleção).
- `npm run build`: build de produção passou.

Não executados por falta de ambiente Supabase de testes/credenciais: cadastro, login, recuperação por e-mail, RLS entre dois clientes, importação SQL real, orçamentos persistidos, propostas/aceites, gestão de projetos e chamados. Não executados porque ainda não existem: upload privado, aprovações de entrega, pagamentos sandbox, webhooks. Revisão visual automatizada, acessibilidade e testes mobile em navegador real ainda pendentes. Portanto, não considerar esta versão liberada para clientes reais.

O smoke test HTTP local foi tentado, mas o servidor de desenvolvimento deste executor encerrou antes de abrir a porta devido a `uv_interface_addresses`/`ERR_SYSTEM_ERROR` do ambiente de rede. O build compilou; a execução HTTP em hospedagem/ambiente normal permanece sem verificação.

Nesta atualização, a migration D1 foi aplicada no ambiente local e o fluxo de navegação e cálculo de plano foi conferido no navegador. O envio pelo navegador local retornou 401 porque o preview gerenciado não injeta identidade ChatGPT; a publicação privada fornece essa identidade. O fluxo completo hospedado ainda precisa ser validado após o deploy.

Atualização seguinte: a migration D1 `0001_many_loners.sql` (atribuição de especialista e mensagens por pedido) foi aplicada localmente sem erro. `npm run typecheck`, 5 testes do catálogo/preço e `npm run build` passaram. O teste HTTP autenticado com duas contas não pôde ser executado no executor: o preview gerenciado usa outro namespace de rede e o Wrangler local falhou com `uv_interface_addresses` antes de abrir a porta. A publicação privada pode aplicar a migration, mas ainda é necessário validar mensagens entre cliente e especialista após cadastrar um usuário em `GROWTH_SPECIALIST_USER_IDS`. Entregas de arquivos e pagamentos continuam pendentes.

`0002_nifty_shape.sql` adiciona entregas privadas e estados de revisão; foi aplicada localmente sem erro. O R2 agora é declarado no manifesto. O upload/download e o aceite ainda exigem teste hospedado com especialista configurado e uma segunda conta de cliente. Pagamentos continuam pendentes de provedor.
