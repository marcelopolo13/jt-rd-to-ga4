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
  const lead = req.body;
  console.log('📬 Lead recebido:', lead);

  const estagio = (lead.estagio || '').toLowerCase();
  let nomeEvento = 'evento_custom';

  if (estagio.includes('lead qualificado')) nomeEvento = 'lead_qualificado';
  else if (estagio.includes('mql')) nomeEvento = 'mql';
  else if (estagio.includes('sql')) nomeEvento = 'sql';
  else if (estagio.includes('venda')) nomeEvento = 'venda';
  else if (estagio.includes('lead')) nomeEvento = 'lead';

  const payload = {
    client_id: lead.client_id || CLIENT_ID_DEFAULT,
    events: [
      {
        name: nomeEvento,
        params: {
          value: Number(lead.valor) || 0,
          currency: "BRL",
          email: lead.email || '',
          nome: lead.nome || '',
          utm_campaign: lead.utm_campaign || '',
          source: lead.source || ''
        }
      }
    ]
  };

  try {
    await axios.post(
      `https://www.google-analytics.com/mp/collect?measurement_id=${GA4_MEASUREMENT_ID}&api_secret=${GA4_API_SECRET}`,
      payload
    );

    console.log(`✅ Evento "${nomeEvento}" enviado p/ GA4 | ${JSON.stringify(payload)}`);
    res.status(200).send({ success: true });
  } catch (err) {
    console.error('❌ Erro enviando p/ GA4:', err.response?.data || err.message);
    res.status(500).send({ error: 'Falha ao enviar para GA4' });
  }
});

app.listen(PORT, () => {
  console.log(`📡 Webhook rodando na porta ${PORT}`);
});