const axios = require('axios');

const integrationAPI = axios.create({
  baseURL: 'https://server-yape.vercel.app/api/integration',
  timeout: 5000,
});

integrationAPI.interceptors.request.use((config) => {
  const token = process.env.YPFK_INTEGRATION_TOKEN?.trim();
  if (!token) {
    throw new Error('Falta configurar YPFK_INTEGRATION_TOKEN.');
  }

  config.headers.set('Authorization', 'Bearer ' + token);
  return config;
});

async function crearTokenAutocompletado(days) {
  try {
    const { data } = await integrationAPI.post('/autocomplete/tokens', { days });

    if (!data?.status) {
      return { ok: false, data: null, message: data?.msg || 'No se pudo generar el token.' };
    }

    return { ok: true, data, message: '' };
  } catch (error) {
    console.error('[API] crearTokenAutocompletado:', error.response?.data || error.message);
    return { ok: false, data: null, message: 'No se pudo generar el token.' };
  }
}

async function crearEnlaceVouchers(telegramId, days) {
  const url = new URL('../xpress/voucher-links', integrationAPI.defaults.baseURL + '/');
  const { data } = await integrationAPI.post(url.href, { telegramId, days });
  return data.code;
}

module.exports = {
  crearEnlaceVouchers,
  crearTokenAutocompletado,
};
