/* Dados de exemplo da demonstração (fictícios). Usado só na demo pública e nos testes. */
(function (root) {
  'use strict';

  var D = 'daniel@audacegalvanica.com.br', C = 'carla@audacegalvanica.com.br', R = 'rafael@audacegalvanica.com.br';
  var NECESS = ['Definir o banho ideal para minha marca', 'Aumentar a durabilidade das peças', 'Melhorar o custo-benefício dos banhos',
    'Lançar ou reposicionar uma coleção', 'Avaliar ou trocar de fornecedor de banho'];
  var MOM = ['Já trabalho com semijoias', 'Estou começando', 'Estou estruturando minha marca'];

  // nome, whatsapp, empresa, cidade, volume, momento(i), necessidade(i), canal, campanha, etapa, responsável, valor,
  // próximo passo, próximo passo em (dias, null = sem), motivo da perda, criado há (dias), etiquetas, nota, 1º contato após (horas),
  // pedidos [há dias, banho, camada, kg, valor]
  var LEADS = [
    ['Mariana Lopes', '11991112222', 'Joias Mari', 'São Paulo - SP', 'De 5 kg a 20 kg', 0, 4, 'Landing page', 'consultoria-dez', 'Negociação', D, 18500, 'Fechar condições do banho de ouro 1 mícron', 0, '', 12, 'Atacado, Amostra enviada', 'Testou 1 kg de amostra e aprovou o acabamento. Quer prazo de 7 dias.', 0.4, []],
    ['Lívia Campos', '11993332211', 'Lívia Bijoux', 'Osasco - SP', 'De 1 kg a 5 kg', 0, 0, 'Anúncio Meta', 'Banho de ouro com garantia', 'Novo', '', 0, '', null, '', 0.05, '', '', null, []],
    ['Patrícia Reis', '19992223333', 'Reis Acessórios', 'Limeira - SP', 'Até 500 g', 1, 0, 'Landing page', 'consultoria-dez', 'Novo', '', 0, '', null, '', 0.1, '', '', null, []],
    ['Fernanda Alves', '41993334444', 'Alves Semijoias', 'Curitiba - PR', 'De 1 kg a 5 kg', 0, 1, 'Landing page', 'consultoria-dez', 'Novo', '', 0, '', null, '', 0.8, '', '', null, []],
    ['Juliana Costa', '31994445555', 'Brilha Mais', 'Belo Horizonte - MG', 'Acima de 20 kg', 2, 3, 'Instagram', '', 'Orçamento enviado', C, 42000, 'Ligar para saber se recebeu o orçamento', -1, '', 9, 'Atacado, Urgente', 'Enviado orçamento de ródio negro e ouro 18k para a coleção de verão.', 2.5, []],
    ['Beatriz Nogueira', '19995556666', 'Bia Bijoux', 'Piracicaba - SP', 'De 1 kg a 5 kg', 0, 2, 'Indicação', '', 'Em contato', R, 6200, 'Enviar tabela de preços por camada', 0, '', 4, 'Varejo', 'Indicada pela Mariana. Hoje banha com outro fornecedor em Limeira.', 1.2, []],
    ['Camila Ferreira', '21996667777', 'Ferreira Joias', 'Rio de Janeiro - RJ', 'De 5 kg a 20 kg', 0, 4, 'Google', 'pesquisa-banho', 'Orçamento enviado', D, 15800, '', null, '', 8, 'Amostra enviada', 'Pediu amostra de banho de prata com verniz.', 0.7, []],
    ['Larissa Mendes', '19997778888', 'LM Acessórios', 'Americana - SP', 'Até 500 g', 1, 0, 'WhatsApp', '', 'Em contato', C, 1800, '', null, '', 7, 'Primeira coleção', 'Primeira coleção, ainda escolhendo fornecedor de peças brutas.', 0.3, []],
    ['Gabriela Pinto', '19994567890', 'Gabi Semijoias', 'Rio Claro - SP', 'De 1 kg a 5 kg', 2, 3, 'Landing page', 'consultoria-dez', 'Negociação', R, 9600, 'Enviar contrato para assinatura', 1, '', 7, 'VIP', 'Quer exclusividade de cor no ouro rosé.', 1.8, []],
    ['Vanessa Freitas', '11995678901', 'Freitas Bijoux', 'Guarulhos - SP', 'Acima de 20 kg', 0, 2, 'Telefone', '', 'Em contato', D, 54000, '', null, '', 2, 'Atacado', 'Ligou pedindo visita técnica.', 0.1, []],
    ['Tatiane Rocha', '62993456789', 'Rocha Joias', 'Goiânia - GO', 'De 1 kg a 5 kg', 0, 4, 'Google', 'pesquisa-banho', 'Perdido', D, 0, '', null, 'Preço: achou o frete caro', 40, '', '', 3, []],
    ['Sabrina Lima', '51992345678', 'Lima Acessórios', 'Porto Alegre - RS', 'Até 500 g', 1, 0, 'Instagram', '', 'Perdido', C, 0, '', null, 'Volume muito baixo', 70, '', '', 6, []],
    ['Débora Santana', '71991239876', 'DS Semijoias', 'Salvador - BA', 'De 1 kg a 5 kg', 0, 1, 'Landing page', 'consultoria-nov', 'Perdido', R, 0, '', null, 'Escolheu outro fornecedor', 120, '', '', 26, []],
    ['Priscila Duarte', '81998761234', 'Pri Acessórios', 'Recife - PE', 'Até 500 g', 1, 0, 'Instagram', '', 'Perdido', C, 0, '', null, 'Sem retorno do cliente', 160, '', '', 9, []],
    ['Renata Oliveira', '11998889999', 'Oliveira Prata', 'Campinas - SP', 'De 5 kg a 20 kg', 0, 1, 'Landing page', 'consultoria-out', 'Fechado', D, 22400, '', null, '', 300, 'Atacado, VIP', 'Fechou banho de ouro 10 milésimos para 12 kg mensais.', 0.5,
      [[280, 'Ouro', '10 milésimos', 12, 7800], [250, 'Ouro', '10 milésimos', 11, 7150], [220, 'Prata', 'com verniz', 6, 2900], [190, 'Ouro', '10 milésimos', 12, 7800], [160, 'Ouro', '10 milésimos', 13, 8450], [130, 'Ouro', '10 milésimos', 12, 7800], [100, 'Ródio branco', '', 4, 3200], [70, 'Ouro', '10 milésimos', 14, 9100], [40, 'Ouro', '10 milésimos', 12, 7800], [12, 'Ouro', '10 milésimos', 15, 9750]]],
    ['Aline Duarte', '19991234567', 'Duarte Semijoias', 'Limeira - SP', 'De 1 kg a 5 kg', 0, 2, 'Feira / evento', '', 'Fechado', R, 7300, '', null, '', 210, 'Varejo', 'Conheceu a Audace na feira de Limeira.', 4,
      [[190, 'Ouro rosé', '1 mícron', 3, 2100], [150, 'Ouro', '1 mícron', 2.5, 1750], [110, 'Ouro rosé', '1 mícron', 3, 2100], [68, 'Ouro', '1 mícron', 2, 1400]]],
    ['Cristina Barros', '35991112233', 'Barros Joias', 'Poços de Caldas - MG', 'De 5 kg a 20 kg', 0, 3, 'Google', 'pesquisa-banho', 'Fechado', C, 16000, '', null, '', 150, 'Atacado', 'Coleção de inverno com ródio negro.', 1,
      [[130, 'Ródio negro', '', 8, 6400], [100, 'Ouro', '1 mícron', 6, 4200], [72, 'Ródio negro', '', 7, 5600], [45, 'Ouro', '1 mícron', 6, 4200], [16, 'Ródio negro', '', 8, 6400]]],
    ['Helena Matos', '47992223344', 'Helena Acessórios', 'Joinville - SC', 'De 1 kg a 5 kg', 2, 2, 'Instagram', '', 'Fechado', R, 4800, '', null, '', 95, 'Primeira coleção', 'Primeira coleção própria.', 3,
      [[80, 'Prata', 'com verniz', 4, 1800], [1, 'Prata', 'com verniz', 5, 2250]]],
    ['Silvia Prado', '16993334455', 'Prado Semijoias', 'Ribeirão Preto - SP', 'De 1 kg a 5 kg', 0, 2, 'Landing page', 'consultoria-set', 'Fechado', D, 5200, '', null, '', 240, '', 'Cliente antiga voltou depois de testar outro fornecedor.', 2,
      [[225, 'Ouro', '5 milésimos', 3, 1650], [195, 'Ouro', '5 milésimos', 3, 1650], [165, 'Ouro', '5 milésimos', 4, 2200], [135, 'Ouro', '5 milésimos', 3, 1650]]],
    ['Paula Teixeira', '27994445566', 'PT Bijoux', 'Vitória - ES', 'Até 500 g', 1, 0, 'Indicação', '', 'Fechado', C, 1500, '', null, '', 55, 'Varejo', '', 5,
      [[40, 'Níquel', '', 0.5, 380], [1, 'Ouro', 'flash', 0.5, 420]]],
    ['Marta Cardoso', '61995556677', 'Cardoso Joias', 'Brasília - DF', 'De 5 kg a 20 kg', 0, 4, 'Google', 'pesquisa-banho', 'Negociação', C, 23000, '', null, '', 21, 'Atacado', 'Comparando preço com fornecedor de Limeira.', 5, []],
    ['Júlia Moreira', '19996667788', 'Moreira Acessórios', 'Limeira - SP', 'De 1 kg a 5 kg', 0, 1, 'WhatsApp', '', 'Orçamento enviado', R, 5100, 'Retornar sobre a cor do ouro velho', 3, '', 14, '', 'Quer cor envelhecida.', 0.9, []],
    ['Elisa Ramos', '85997778899', 'Elisa Semijoias', 'Fortaleza - CE', 'Até 500 g', 1, 0, 'Instagram', '', 'Fechado', C, 900, '', null, '', 260, '', '', 12, [[245, 'Ouro', 'flash', 0.4, 300]]],
    ['Natália Freire', '41998880011', 'Freire Joias', 'Londrina - PR', 'De 1 kg a 5 kg', 0, 3, 'Landing page', 'consultoria-ago', 'Perdido', D, 0, '', null, 'Prazo de entrega', 330, '', '', 30, []],
    ['Rosana Vieira', '19999990022', 'Vieira Acessórios', 'Limeira - SP', 'De 1 kg a 5 kg', 2, 1, 'Feira / evento', '', 'Fechado', R, 3600, '', null, '', 180, 'Varejo', '', 2, [[170, 'Ouro', '1 mícron', 2, 1400], [120, 'Ouro', '1 mícron', 2, 1400]]]
  ];

  function iso(diasAtras, horas) { return new Date(Date.now() - diasAtras * 864e5 + (horas || 0) * 36e5); }
  function dataStr(diasAtras) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() - diasAtras * 864e5)); }

  function semear(gas, senhaAdmin) {
    var c = gas.chamar;
    gas.setup();
    var temp = (gas.logs.join('\n').match(/Senha temporária: (\S+)/) || [])[1];
    var tk = c({ acao: 'login', email: D, senha: temp }).token;
    tk = c({ acao: 'trocar_senha', token: tk, atual: temp, nova: senhaAdmin }).token;
    c({ acao: 'salvar_usuario', token: tk, usuario: { email: D, nome: 'Daniel', perfil: 'Administrador', ativo: true, recebe_leads: true } });
    c({ acao: 'salvar_usuario', token: tk, usuario: { nome: 'Carla Martins', email: C, perfil: 'Vendedor' } });
    c({ acao: 'salvar_usuario', token: tk, usuario: { nome: 'Rafael Souza', email: R, perfil: 'Vendedor' } });
    c({ acao: 'salvar_config', token: tk, config: { link_avaliacao: 'https://g.page/r/audace-galvanica/review', distribuicao: 'rodizio' } });

    var L = gas.sheets.Leads, H = gas.sheets.Historico, P = gas.sheets.Pedidos;
    var col = function (aba, nome) { return aba.data[0].indexOf(nome); };
    var linha = function (aba, id) { for (var i = 1; i < aba.data.length; i++) if (aba.data[i][0] === id) return aba.data[i]; return null; };

    LEADS.forEach(function (s) {
      var lead = c({ acao: 'salvar_lead', token: tk, lead: {
        nome: s[0], whatsapp: s[1], empresa: s[2], cidade: s[3], volume: s[4], momento: MOM[s[5]], necessidade: NECESS[s[6]],
        canal: s[7], responsavel: s[10], valor_estimado: s[11] || '', proxima_acao: s[12], proxima_data: s[13] === null ? '' : dataStr(-s[13]), etiquetas: s[16]
      } }).lead;
      var id = lead.id;
      if (s[17]) c({ acao: 'nota', token: tk, lead_id: id, tipo: s[7] === 'Telefone' ? 'Ligação' : 'WhatsApp', texto: s[17] });
      (s[19] || []).forEach(function (p) {
        c({ acao: 'salvar_pedido', token: tk, pedido: { lead_id: id, data: dataStr(p[0]), banho: p[1], camada: p[2], quilos: p[3], valor: p[4] } });
      });
      if (s[9] !== 'Novo' && s[9] !== 'Fechado') c({ acao: 'mover_lead', token: tk, id: id, etapa: s[9], motivo: s[14] });

      // Datas realistas direto na planilha de exemplo
      var row = linha(L, id), criado = iso(s[15]);
      row[col(L, 'criado_em')] = criado;
      row[col(L, 'atualizado_em')] = iso(Math.min(s[15], s[9] === 'Orçamento enviado' ? 5 : 2));
      row[col(L, 'responsavel')] = s[10];
      row[col(L, 'canal')] = s[7];
      row[col(L, 'primeiro_contato_em')] = s[18] === null ? '' : new Date(criado.getTime() + s[18] * 36e5);
      if (s[7] === 'Anúncio Meta') {
        row[col(L, 'origem')] = 'Anúncio de clique para WhatsApp (ad) | https://fb.me/audace-banho';
        row[col(L, 'utm_campaign')] = s[8]; row[col(L, 'utm_source')] = 'meta_ads'; row[col(L, 'utm_medium')] = 'click_to_whatsapp';
        c({ acao: 'nota', token: tk, lead_id: id, tipo: 'Nota', texto: 'Mensagem recebida: Vi o anúncio, quero saber o preço do banho de ouro.' });
      } else if (s[7] === 'Landing page' || s[8]) {
        row[col(L, 'origem')] = 'Landing page Audace Galvânica (audacegalvanica.com.br)' + (s[8] ? ' | utm_campaign=' + s[8] : '');
        row[col(L, 'utm_campaign')] = s[8];
        row[col(L, 'utm_source')] = s[8] ? (s[7] === 'Google' ? 'google' : 'instagram') : '';
      }
      if (s[9] === 'Fechado') row[col(L, 'fechado_em')] = s[19].length ? iso(s[19][0][0]) : iso(s[15] * 0.6);
      if (s[9] === 'Perdido') row[col(L, 'fechado_em')] = iso(s[15] - Math.max(2, s[15] * 0.2));
      for (var i = 1, n = 0; i < H.data.length; i++) if (H.data[i][1] === id) { H.data[i][2] = new Date(criado.getTime() + (n++) * (s[18] || 1) * 36e5); }
    });
    // Pedidos registrados no dia do pedido
    for (var j = 1; j < P.data.length; j++) P.data[j][col(P, 'criado_em')] = P.data[j][col(P, 'data')];

    // Um arquivo de exemplo
    var mari = L.data.filter(function (r) { return r[3] === 'Mariana Lopes'; })[0];
    var txt = 'Orçamento Audace Galvânica\nBanho de ouro 1 mícron\n5 kg por mês\nPrazo: 7 dias úteis\n';
    c({ acao: 'anexar', token: tk, lead_id: mari[0], nome: 'orcamento-joias-mari.txt', tipo: 'text/plain', dados: btoaUtf8(txt) });
    return tk;
  }

  function btoaUtf8(s) {
    var bytes = new TextEncoder().encode(s), bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return typeof btoa === 'function' ? btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { semear: semear };
  else root.semearDemo = semear;
})(this);
