# Audace CRM

CRM da Audace Galvânica para cuidar dos leads e da carteira de clientes: do primeiro contato até a recompra.

- **Banco de dados:** uma planilha do Google, que pode ser aberta e editada a qualquer momento.
- **API e automações:** um Google Apps Script ligado à planilha (`apps-script/Code.gs`).
- **Painel:** HTML, CSS e JavaScript puros (sem build), na Vercel em `crm.audacegalvanica.com.br`. Pode ser instalado como aplicativo no celular e no computador.
- **Entrada automática:** o formulário da landing page e as mensagens que chegam no WhatsApp viram leads na coluna "Novo", com canal, origem e campanha (UTM ou nome do anúncio).
- **Demonstração pública:** https://audace-crm-demo.vercel.app, com dados de exemplo e o mesmo código (gerada por `demo-build/build-demo.py`).

## Telas

| Tela | Para que serve |
|---|---|
| **Início** | Indicadores do mês (leads, vendas, conversão, tempo de 1ª resposta), agenda de hoje, funil, gráfico de leads e vendas em 12 meses, origem dos leads, novos sem contato, sugestões de acompanhamento, clientes para reativar e leads sem próximo passo. |
| **Agenda** | Calendário do mês com retornos, pedidos e recompras previstas. O calendário pequeno da lateral leva direto ao dia escolhido. |
| **Funil** | Etapas Novo, Em contato, Orçamento enviado, Negociação, Fechado e Perdido. Basta arrastar o cartão de uma coluna para outra. |
| **Leads** | Lista com filtros (etapa, responsável, canal, etiqueta), busca, exportação para Excel e importação de contatos. |
| **Clientes** | Carteira de quem já comprou: pedidos, total, ticket médio, próxima compra prevista e quem precisa ser reativado. |
| **Relatórios** | Leads por canal e campanha, funil, tempo de 1ª resposta por vendedor, faturamento por vendedor, faixas de volume, banhos mais pedidos, motivos de perda, mapa por estado e cidades. Também envia o relatório do mês em PDF. |
| **Ajustes** | Minha conta, equipe, distribuição e avisos, mensagens prontas, WhatsApp oficial e importação. |

## O que o CRM faz sozinho

1. **Aviso de lead novo por e-mail**, na hora, para o responsável ou para os administradores, com o botão de WhatsApp já pronto.
2. **Resumo do dia às 8h** (de segunda a sábado) para cada pessoa: retornos, atrasados, novos sem contato, sem próximo passo e clientes para reativar.
3. **Rodízio de leads do site** entre quem está marcado para "receber leads" (opcional, em Ajustes).
4. **Alerta de lead esquecido**: um lead novo sem contato depois de X horas gera um e-mail para o responsável e para os administradores, das 7h às 20h.
5. **Tempo de primeira resposta**, medido quando o lead sai de "Novo" ou recebe o primeiro contato registrado.
6. **Mensagens prontas de WhatsApp** com variáveis ({nome}, {empresa}, {vendedor} e outras). O CRM sugere a mensagem certa para a etapa do lead.
7. **Sugestões de acompanhamento**: orçamento sem resposta há 3 dias, negociação parada, amostra enviada, cliente que comprou há poucos dias.
8. **WhatsApp oficial (API da Meta)**: boas-vindas automáticas para o lead do site. Fica desligado até as credenciais serem configuradas.
9. **Etiquetas** livres nos leads, com filtro.
10. **Pedidos dos clientes** (banho, camada, quilos, valor). Ao registrar o primeiro pedido, o lead passa para "Fechado".
11. **Lembrete de recompra**, calculado pela média de dias entre os pedidos de cada cliente.
12. **Pedido de avaliação no Google** pelo WhatsApp, com o link do Perfil da Empresa.
13. **Relatório mensal em PDF** no dia 1, para os administradores.
14. **Mapa de leads e clientes** por estado (lido da cidade ou do DDD).
15. **Importação de contatos** por arquivo CSV, ignorando WhatsApp repetido.
16. **Arquivos no lead** (fotos, orçamentos, PDFs de até 10 MB), guardados no Google Drive da conta dona da planilha.
17. **Aplicativo instalável** no celular e no computador.

Outras regras:

- Para marcar um lead como **Perdido**, é obrigatório informar o motivo.
- Se a mesma pessoa preencher o formulário do site de novo, o lead **não é duplicado**: o novo pedido entra no histórico.
- Cada mudança fica no **histórico** do lead.

Perfis:

- **Vendedor:** trabalha os leads. Em "Meus", vê os próprios leads e os ainda sem responsável.
- **Administrador:** faz o mesmo que o vendedor e também gerencia a equipe, os ajustes, as mensagens e a importação, e pode excluir leads.

## Instalação (uma vez, cerca de 15 minutos)

Faça com a conta Google da Audace que vai ser a dona dos dados, por exemplo a do Daniel. Os e-mails automáticos saem por essa conta.

### 1. Criar a planilha e o script

1. Crie uma planilha nova no Google Sheets com o nome **Audace CRM**.
2. Abra **Extensões > Apps Script**.
3. Apague o conteúdo de `Código.gs` e cole todo o conteúdo de `apps-script/Code.gs`.
4. Em **Configurações do projeto**, marque "Mostrar o arquivo de manifesto appsscript.json". Depois, no editor, cole o conteúdo de `apps-script/appsscript.json` no arquivo de manifesto. Isso fixa o fuso de Brasília e as permissões.
5. Salve.

### 2. Preparar abas, mensagens, automações e o primeiro administrador

1. Escolha a função **setup** e clique em **Executar**.
2. Autorize o acesso. O Google pede permissão para a planilha, para enviar e-mails, para criar gatilhos de horário, para o Drive (arquivos dos leads) e para conexões externas (só usada pela API do WhatsApp). Na tela "O Google não verificou este app", clique em **Avançado > Acessar Audace CRM**. O app é seu, por isso o aviso.
3. Abra o **Registro de execução** e anote a **senha temporária** do administrador.

A planilha ganha as abas **Leads**, **Historico**, **Pedidos**, **Anexos**, **Modelos**, **Usuarios** e **Config**. Não renomeie as abas nem os cabeçalhos da linha 1.

### 3. Publicar a API

1. **Implantar > Nova implantação > App da Web**.
2. "Executar como": **Eu**. "Quem pode acessar": **Qualquer pessoa**.
3. Copie o endereço que termina em **/exec**.

"Qualquer pessoa" é necessário para o site e o painel falarem com a planilha. Ninguém lê dados sem login: só a criação de lead pelo formulário do site é pública.

### 4. Ligar o painel e o site

1. Em `audace-crm/config.js`, cole o endereço em `api: '...'`.
2. Em `audace-galvanica/index.html`, cole o mesmo endereço no atributo `data-crm="..."` do formulário.
3. Publique as duas pastas na Vercel.

### 5. Primeiro acesso

1. Abra **crm.audacegalvanica.com.br**, entre e troque a senha em **Ajustes > Minha conta**.
2. Em **Ajustes > Equipe**, ajuste seu nome e crie os acessos da equipe.
3. Em **Ajustes > Distribuição e avisos**, escolha manual ou rodízio, cole o link de avaliação do Google e clique em **Enviar e-mail de teste**.

### Leads automáticos pelo WhatsApp

Cada mensagem recebida no WhatsApp da Audace vira lead, ou entra no histórico de quem já é lead ou cliente, sem duplicar. O CRM identifica três origens:

- **Anúncio Meta:** a pessoa clicou num anúncio de clique para WhatsApp. O nome do anúncio vira a campanha.
- **Landing page:** a pessoa usou os botões do site, que já abrem com a frase "Vim pelo site da Audace Galvânica", ou o formulário.
- **WhatsApp:** mensagem direta.

Caminho: Meta → `https://crm.audacegalvanica.com.br/api/whatsapp` (função na Vercel, `api/whatsapp.js`) → Apps Script. A função só repassa a mensagem e a assinatura da Meta. O Apps Script confere a assinatura antes de criar qualquer lead.

1. O número precisa estar na API oficial do WhatsApp (Cloud API). A Meta permite manter o mesmo número também no app WhatsApp Business (coexistência), conforme a disponibilidade da conta. Receber mensagens não tem custo.
2. Na Vercel, projeto `audace-crm`, crie a variável de ambiente `CRM_API_URL` com o endereço /exec e publique de novo.
3. No Meta for Developers, em **WhatsApp > Configuração > Webhook**, use a URL `https://crm.audacegalvanica.com.br/api/whatsapp` e o token de verificação mostrado em **Ajustes > WhatsApp oficial > Ver dados de conexão** (o `setup` gera o token). Assine o campo `messages`.
4. No Apps Script, em **Propriedades do script**, adicione `WA_APP_SECRET` com a chave secreta do app (Configurações do app > Básico).
5. Mande uma mensagem de teste para o número da Audace. Em **Ver dados de conexão**, aparece o horário da última mensagem recebida.

Use o domínio `crm.audacegalvanica.com.br`: os endereços `*.vercel.app` do projeto têm proteção de acesso e a Meta não consegue chamá-los.

### Boas-vindas automáticas pelo WhatsApp (opcional, tem custo na Meta)

1. No Meta Business, crie o app do WhatsApp, registre o número e aprove um modelo de mensagem com uma variável no corpo (o primeiro nome).
2. No Apps Script, em **Configurações do projeto > Propriedades do script**, adicione `WA_TOKEN` (token permanente) e `WA_PHONE_ID` (ID do número). O token fica só ali, nunca na planilha.
3. Em **Ajustes > WhatsApp oficial**, preencha o nome do modelo e ative.

## Atualizar o script depois

1. Cole a nova versão do `Code.gs` no editor e rode **setup** de novo. Ele só acrescenta o que falta e não apaga dados.
2. **Implantar > Gerenciar implantações**, lápis, **Versão: Nova versão**. O endereço /exec continua o mesmo.

## Senha esquecida

- **Vendedor:** um administrador abre **Ajustes > Equipe > Editar** e marca "Gerar nova senha temporária".
- **Administrador dono da planilha:** no editor do Apps Script, rode a função **redefinirMinhaSenha**. A nova senha aparece no registro de execução.

## Segurança

- Senhas guardadas só como hash (SHA-256 com sal, 500 voltas).
- Sessão de 30 dias, assinada com chave secreta nas propriedades do script. Cai na hora se a pessoa for desativada ou trocar a senha.
- 5 senhas erradas bloqueiam o login por 10 minutos.
- O formulário público tem campo isca contra robôs, limite de um envio por número a cada 60 s e limpeza de textos contra fórmulas na planilha.
- Arquivos dos leads ficam no Drive da conta dona e são entregues pelo próprio CRM, só para quem está logado.
- O painel tem `noindex` e política de conteúdo restrita (CSP).
- Quem tem acesso de edição à planilha vê todos os dados: compartilhe a planilha só com administradores.

## Limites conhecidos

- O Google Sheets aguenta bem dezenas de milhares de leads. Por volta de 20 mil linhas, vale arquivar os antigos numa aba separada.
- Cotas do Google: na conta comum, cerca de 100 e-mails por dia e 20 mil chamadas da API por dia. No Google Workspace, 1.500 e-mails e 100 mil chamadas.

## Arquivos

```
audace-crm/
  index.html, styles.css, app.js   painel
  config.js                        endereço da API (/exec)
  sw.js, manifest.webmanifest      aplicativo instalável
  api/whatsapp.js                  ponte do webhook do WhatsApp (função na Vercel)
  vercel.json                      cabeçalhos de segurança e noindex
  apps-script/Code.gs              API, automações e relatórios
  apps-script/appsscript.json      manifesto (fuso e permissões)
  demo-build/                      demonstração pública e simulação do Google para testes
audace-crm-demo/                   demonstração gerada (projeto separado na Vercel)
```
