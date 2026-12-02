# Audace CRM

CRM simples para a equipe da Audace Galvânica cuidar dos leads: do primeiro contato até a venda fechada.

- **Banco de dados:** uma planilha do Google, que pode ser aberta e editada a qualquer momento.
- **API:** um Google Apps Script ligado à planilha (`apps-script/Code.gs`).
- **Painel:** HTML, CSS e JavaScript puros (sem build), hospedado na Vercel em `crm.audacegalvanica.com.br`.
- **Entrada automática:** o formulário da landing page cria o lead na coluna "Novo", com canal, origem e campanha (UTM).

## O que a equipe faz no CRM

| Tela | Para que serve |
|---|---|
| **Hoje** | Lista do dia: retornos atrasados e marcados para hoje, leads novos esperando o primeiro contato, leads sem próximo passo e a agenda dos próximos 7 dias. |
| **Funil** | Quadro com as etapas Novo, Em contato, Orçamento enviado, Negociação, Fechado e Perdido. No computador, basta arrastar o cartão; no celular, toque no lead e escolha a etapa. |
| **Leads** | Lista completa com filtros (etapa, responsável, canal), busca e exportação para Excel (CSV). |
| **Relatórios** | Leads recebidos, vendas, taxa de conversão, tempo até fechar, leads por canal, por faixa de volume, motivos de perda, vendas por responsável e por campanha. |
| **Equipe** (só administrador) | Criar acessos, trocar perfil, desativar pessoas e gerar senha temporária nova. |

Regras que deixam o CRM eficiente:

- Todo lead aberto precisa de um **próximo passo com data**. Quem não tem aparece em "Sem próximo passo".
- O **primeiro WhatsApp** enviado pelo CRM a um lead "Novo" já o move para "Em contato".
- Para marcar um lead como **Perdido**, é preciso informar o motivo. Os motivos alimentam os relatórios.
- Se a mesma pessoa preencher o formulário do site de novo, o CRM **não duplica**: registra o novo pedido no histórico do lead em aberto.
- Cada mudança fica no **histórico** do lead: etapa, responsável, agenda, ligações, WhatsApp e notas.
- O painel se **atualiza sozinho** a cada minuto e avisa quando chega lead novo.

Perfis:

- **Vendedor:** vê e trabalha todos os leads. Em "Meus", vê os próprios leads e os que ainda não têm responsável.
- **Administrador:** faz o mesmo que o vendedor e também gerencia a equipe e exclui leads.

## Instalação (uma vez, cerca de 10 minutos)

Faça com a conta Google da Audace que vai ser a dona dos dados, por exemplo a do Daniel.

### 1. Criar a planilha e o script

1. Crie uma planilha nova no Google Sheets com o nome **Audace CRM**.
2. Abra o editor de script pelo menu **Extensões > Apps Script**.
3. Apague o conteúdo do arquivo `Código.gs` e cole todo o conteúdo de `apps-script/Code.gs`.
4. Opcional: em **Configurações do projeto**, marque "Mostrar o arquivo de manifesto appsscript.json" e cole o conteúdo de `apps-script/appsscript.json`. Isso fixa o fuso de Brasília e limita as permissões ao mínimo.
5. Salve (ícone de disquete).

### 2. Preparar as abas e o primeiro administrador

1. No topo do editor, escolha a função **setup** e clique em **Executar**.
2. Autorize o acesso. Na tela "O Google não verificou este app", clique em **Avançado > Acessar Audace CRM**. O app é seu, por isso o aviso.
3. Abra o **Registro de execução**. Ele mostra o e-mail do administrador e uma **senha temporária**. Anote a senha.

A planilha ganha 3 abas: **Leads**, **Historico** e **Usuarios**. Não renomeie as abas nem os cabeçalhos da linha 1.

### 3. Publicar a API

1. Clique em **Implantar > Nova implantação**.
2. Em "Tipo", escolha **App da Web**.
3. Preencha "Executar como" com **Eu** e "Quem pode acessar" com **Qualquer pessoa**.
4. Clique em **Implantar** e copie o endereço que termina em **/exec**.

"Qualquer pessoa" é necessário para o site e o painel conseguirem falar com a planilha. Mesmo assim, ninguém lê dados sem login: só a criação de lead pelo formulário do site é pública.

### 4. Ligar o painel e o site

1. No arquivo `audace-crm/config.js`, cole o endereço em `api: '...'`.
2. No arquivo `audace-galvanica/index.html`, cole o mesmo endereço no atributo `data-crm="..."` do formulário.
3. Publique as duas pastas na Vercel. O e-mail pelo FormSubmit e o WhatsApp continuam funcionando como antes.

### 5. Primeiro acesso

1. Abra **crm.audacegalvanica.com.br** e entre com o e-mail e a senha temporária.
2. Troque a senha em **Trocar senha**, no canto inferior esquerdo.
3. Ajuste seu nome em **Equipe > Editar** (ele aparece na mensagem de WhatsApp).
4. Crie os acessos da equipe em **Equipe > Adicionar pessoa**. O sistema mostra uma senha temporária para você enviar.

## Atualizar o script depois

Quando o `Code.gs` mudar:

1. Cole a nova versão no editor.
2. Rode **setup** de novo. Ele só acrescenta o que falta e não apaga dados.
3. Vá em **Implantar > Gerenciar implantações**, clique no lápis e escolha **Versão: Nova versão**. Assim o endereço /exec continua o mesmo.

## Senha esquecida ou administrador bloqueado

- **Vendedor:** um administrador abre **Equipe > Editar** e marca "Gerar nova senha temporária".
- **Administrador (dono da planilha):** no editor do Apps Script, escolha a função **redefinirMinhaSenha** e clique em **Executar**. A nova senha aparece no registro de execução.

## Segurança

- As senhas ficam guardadas só como hash (SHA-256 com sal, 500 voltas). Ninguém consegue ler a senha na planilha.
- A sessão dura 30 dias, é assinada com uma chave secreta guardada nas propriedades do script e cai na hora se a pessoa for desativada ou trocar a senha.
- Depois de 5 senhas erradas, o login fica bloqueado por 10 minutos.
- O formulário público tem campo isca contra robôs, limite de um envio por número a cada 60 s e limpeza de textos contra fórmulas na planilha.
- O painel tem `noindex` (não aparece no Google) e política de conteúdo restrita (CSP).
- Quem tem acesso de edição à **planilha** vê todos os dados. Compartilhe a planilha só com administradores.

## Limites conhecidos

- O Google Sheets aguenta bem dezenas de milhares de leads. Por volta de 20 mil linhas, o carregamento começa a ficar lento. Nesse ponto, vale arquivar os leads antigos numa aba separada.
- As cotas gratuitas do Apps Script cobrem com folga uma equipe pequena: cerca de 20 mil chamadas por dia na conta comum e 100 mil no Google Workspace.

## Arquivos

```
audace-crm/
  index.html, styles.css, app.js   painel
  config.js                        endereço da API (/exec)
  vercel.json                      cabeçalhos de segurança e noindex
  apps-script/Code.gs              API da planilha
  apps-script/appsscript.json      manifesto (fuso e permissões)
```
