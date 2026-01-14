require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

const GA4_MEASUREMENT_ID = process.env.GA4_MEASUREMENT_ID;
const GA4_API_SECRET = process.env.GA4_API_SECRET;
const CLIENT_ID_DEFAULT = process.env.CLIENT_ID_DEFAULT || '555.555';

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('🚀 jt-rd-to-ga4 Webhook ativo!');
});

app.post('/rd-to-ga4', async (req, res) => {
  const payloadRD = req.body;
  console.log('📬 Lead recebido:', JSON.stringify(payloadRD, null, 2));

  const lead = payloadRD.leads?.[0];
  if (!lead) {
    return res.status(400).send({ error: 'Lead não encontrado no payload.' });
  }

  // Dados básicos
  const nome = lead.name || '';
  const email = lead.email || '';
  const estagio = lead.lead_stage || '';
  const empresa = lead.company || '';
  const cidade = lead.city || '';
  const estado = lead.state || '';
  const valor = Number(lead.custom_fields?.valor_da_venda || 0);

  // Dados de origem
  const origem = lead.conversion_origin || {};
  const source = origem.source || '';
  const medium = origem.medium || '';
  const campaign = origem.campaign || '';
  const channel = origem.channel || '';

  // Nome do evento GA4 com base no estágio
  const nomeEvento = mapearEvento(estagio);

  const gaPayload = {
    client_id: CLIENT_ID_DEFAULT,
    events: [
      {
        name: nomeEvento,
        params: {
          value: valor,
          currency: 'BRL',
          email,
          nome,
          empresa,
          cidade,
          estado,
          source,
          medium,
          utm_campaign: campaign,
          channel
        }
      }
    ]
  };

  try {
    await axios.post(
      `https://www.google-analytics.com/mp/collect?measurement_id=${GA4_MEASUREMENT_ID}&api_secret=${GA4_API_SECRET}`,
      gaPayload
    );

    console.log(`✅ Evento "${nomeEvento}" enviado p/ GA4 com origem: ${source}/${medium} | Valor: R$${valor}`);
    res.sendStatus(200);
  } catch (err) {
    console.error('❌ Erro ao enviar para GA4:', err.response?.data || err.message);
    res.sendStatus(500);
  }
});

function mapearEvento(estagio = '') {
  const estagioLower = estagio.toLowerCase();
  if (estagioLower.includes('lead qualificado')) return 'lead_qualificado';
  if (estagioLower.includes('mql')) return 'mql';
  if (estagioLower.includes('sql')) return 'sql';
  if (estagioLower.includes('venda')) return 'venda';
  if (estagioLower.includes('lead')) return 'lead';
  return 'evento_custom';
}

app.listen(PORT, () => {
  console.log(`📡 Webhook rodando na porta ${PORT}`);
});
