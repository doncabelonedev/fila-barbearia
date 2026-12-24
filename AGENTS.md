# O que é este projeto?

Fila digital para uma barbearia com apenas 1 barbeiro.

# Regras de negocio

- O cliente que esta com status serving é a posicao 1 da fila.
- Posicao do cliente = contagem de linhas ativas (waiting + serving), nunca a coluna `position` crua.
- A coluna `position` pode ter buracos. Quem renumera para 1..N é a aplicacao, em `src/lib/queuePositions.ts`, depois de TODA mudanca de status.
- Pessoas na frente = posicao - 1. Inclui quem esta em atendimento.
- Convidado (`parent_queue_id`) e cliente sem telefone (telefone `manual_%`) ocupam cadeira: contam na posicao e no ETA (horario estimado de atendimento), mas nao recebem mensagem. Regra em `src/lib/queueNotificationRules.ts`.
- Corte de fechamento: o cliente entra se o inicio estimado do atendimento (fim da fila atual) for ate `close_time`, inclusive. O servico pode terminar depois do fechamento; duracao dos servicos e tamanho do grupo nao bloqueiam (basta o grupo comecar a tempo). Desligado no almoco e na pre-abertura. Regra em `src/lib/schedule.ts` (`startsBeforeClosing`).
- ETA sempre arredondado para o multiplo de 5 min mais proximo. Site e n8n usam a mesma regra, senao divergem.
- Notificacao de mudanca de posicao sai no ENCERRAMENTO do atendimento. Iniciar com a cadeira vazia nao move ninguem. So dispara com o painel do barbeiro aberto.
- Nao existe mais aviso de atraso para o cliente. O n8n (a cada 5 min) so recalcula o atendimento estourado e avisa o barbeiro.
- "Sua vez chegou" sai uma unica vez por cliente, pelo evento NEXT. Depois dele o cliente nao recebe mais NEAR/UPDATE.
- Toda mensagem de envio unico (NEXT, NEAR, entrada) e marcada no banco ANTES de enviar (`src/lib/queueNotificationFlags.ts`), para dois paineis abertos nao enviarem em dobro.
- Mensagem de entrada (JOINED) sai do site do cliente e grava `joined_notified_at`. Se ficar vazia por mais de 1 min, o painel do barbeiro reenvia.
- Atendimento estourado: a duracao vira "tempo decorrido + 10 min" (teto 180) a cada ciclo do n8n.
- Campanha: o site grava a campanha e os destinatarios (`campaign_recipients`, status `pending`) e chama o n8n so com `{ campaign_id }`. O n8n envia apenas os `pending` e, no fim, APAGA os `sent`. A tabela nao e historico: depois do envio so sobram contatos com problema (`error` / `invalid_number`), que o barbeiro resolve na tela ("Tentar novamente" volta para `pending` e chama o n8n; "Excluir da campanha" apaga a linha e diminui `recipient_count`). Concluida = sem pendencias. Enviados = `recipient_count - pendentes - com problema`. Sem envio ha 10 min, a tela mostra "Interrompida" e permite "Retomar envio". Regra em `src/lib/campaignProgress.ts`.

- Sessao do cliente: o navegador lembra a pessoa (`barber_customer_id`, como um login) e a entrada na fila (`barber_queue_id`). Ao abrir o site, `SessionManager` (`src/App.tsx`) procura pela entrada e depois pela pessoa: se estiver na fila, volta para o acompanhamento; se nao, home normal. Erro de rede nunca apaga a sessao nem mostra a home: tenta de novo a cada 3 s. Vale por navegador. Regra em `src/lib/activeQueueEntry.ts`.

- Temas de fim de ano: Natal (neve + gorro) de 18/12 00h ate 25/12 23h; Ano Novo (fogos + champanhe) de 26/12 00h ate 01/01 23h; fora disso, site normal. Aparecem na entrada da fila, no acompanhamento e no painel. Cada um liga/desliga em Configuracoes (`shop_settings.christmas_theme_enabled` / `new_year_theme_enabled`). Calendario em `src/lib/seasonalTheme.ts`; efeitos com as libs `react-snowfall` e `@fireworks-js/react` em `src/components/seasonal/`. `?tema=natal` ou `?tema=ano-novo` na URL forca o tema para pre-visualizar.

- Letreiro: aviso rolando, fixo no topo das telas do cliente (entrada da fila, acompanhamento e atendimento; nao aparece no painel). Em Configuracoes o barbeiro liga/desliga, escreve o texto e escolhe entre 4 cores (`shop_settings.marquee_enabled` / `marquee_text` / `marquee_color`). Sem texto nao aparece. Cores e velocidade em `src/lib/marquee.ts`; componentes em `src/components/marquee/`.

- Conexao do WhatsApp (WAHA): em Configuracoes o barbeiro conecta o numero lendo um QR Code. O navegador nunca fala direto com o WAHA: chama `/api/whatsapp` (funcoes da Vercel em `api/`), que usam `server/waha.ts` com a API key no servidor e conferem o PIN do barbeiro (cabecalho `x-admin-pin` = `VITE_ADMIN_PIN`). Sessao unica `WAHA_SESSION` (padrao `default`), a mesma do n8n. Com `WAHA_WEBHOOK_URL` preenchida, conectar grava na sessao o webhook do agente (eventos `message` e `message.any`). No `npm run dev`, `server/viteDevApi.ts` serve as funcoes de `api/`.

# Locais de hospedagem

- Projeto de producao esta hospedado na Vercel.
- Projeto utiliza o supabase para banco de dados.

# Banco de dados

- O MCP supabase (`.mcp.json`, project_ref `cvyhwjhkoikzophdbkxs`) esta em modo leitura e aponta para a base de DESENVOLVIMENTO, a mesma do projeto executado aqui.

# Regras de desenvolvimento

- Sempre utilize as melhores tecnicas de clean code
- Sempre evite duplicidade de códigos
- Toda modificacao que necessitar de alteracao no banco de dados, crie arquivos de migrations com versoes sequenciais: V01, V02 etc.
- `migrations/migration-manual.sql` é historico: nao anexar nada novo nele. A proxima alteracao começa em `migrations/V01__descricao.sql`.
- Toda migration tambem atualiza o estado-alvo completo em `supabase_schema.sql`.
- Nada de trigger ou function no banco. Toda regra fica no codigo da aplicacao ou na query do n8n.
- Implementacoes claras para que eu tambem consiga realizar ajustes e manutencoes sem muito esforco para entender os fluxos das funcoes
