const XPRESS_BOT_USERNAME = 'yapexpress_bot';
const APK_FILE = 'files/Yape_Fake.apk';

const SERVICES = [
  {
    id: '1',
    img: 'yape.png',
    option: 'Yape Fake',
    message: [
      '🚀 **YAPE FAKE ACTUALIZADO 2026**',
      '',
      'Activa tu licencia de forma segura aquí.',
      '💰 **Precio:** S/ 50',
      '',
      '✅ **Pago único**',
      '✅ **Acceso permanente**',
      '✅ **Actualizaciones automáticas**',
      '',
      'Si deseas adquirirlo, escribe: `/pagar`',
    ],
  },
  {
    id: '2',
    img: 'xpress.png',
    option: 'Bot Resellers',
    message: [
      '🚀 **BOT YAPE XPRESS**',
      '',
      'Gestiona y activa licencias de Yape Fake.',
      'Compra créditos y utilízalos para activar cuentas.',
      '',
      '✅ **Sistema de créditos**',
      '✅ **Activación inmediata**',
      '✅ **Control total de tus consumos e historial**',
      '',
      'Ideal para resellers que buscan ganar comisiones y manejar sus propias activaciones.',
      '',
      '🤖 Bot: @' + XPRESS_BOT_USERNAME,
      '🎬 Escribe `/tutorial` en el bot y mira cómo funciona',
    ],
  },
  {
    id: '3',
    img: 'followers.png',
    option: 'Seguidores',
    message: [
      '🚀 **SEGUIDORES PARA REDES SOCIALES**',
      '',
      '💯 Impulsa tu perfil y aumenta tu alcance.',
      '',
      '✅ **Entrega inmediata**',
      '✅ **Tiempo de servicio:** 5 a 30 minutos',
      '✅ **Sin límite de cantidad**, tú decides',
      '',
      'Si deseas solicitar un pedido, escribe: `/pagar`',
      ,
    ],
  },
  {
    id: '4',
    img: 'doxing.png',
    option: 'Doxeos',
    message: [
      '🔎 **SERVICIOS DE DOXEOS**',
      '',
      'Realiza búsquedas mediante:',
      '',
      '✅ **DNI o nombres completos**',
      '✅ **Número de celular**',
      '✅ **Placa vehicular**',
      '',
      'Si deseas solicitar una consulta, escribe: `/pagar`',
    ],
  },
];

function getTokenMessage(days) {
  return `🎉 **AUTOCOMPLETADO POR ${days} DÍA${days > 1 ? 'S' : ''}**

Para empezar a usarlo:

✅ 1. Copia el token.
✅ 2. Ve a **Configuración**.
✅ 3. Pégalo y pulsa **"Activar"**.

🚀 **Este es tu token:** 👇👇👇`;
}

function getRechargeText(credits, amount) {
  return [
    `⚡ **Recarga — ${credits} créditos**`,
    `🗓️ **Total pagar** — S/ ${amount.replace(',', '.')} 💰`,
    '',
    '📲 Escanea el QR, realiza el pago y envíame el comprobante por este chat ✅',
    '⚡ Activación rápida y soporte incluido ⚡',
  ].join('\n');
}

function getPriceApp() {
  return [
    '🚀 **YAPE FAKE APP - ANDROID/IPHONE** 🚀',
    '',
    '🗓️ **Pago único** — S/ 50 💰',
    '',
    '📲 Realiza el pago y envíame el comprobante por este chat ✅',
    '⚡ Activación rápida y soporte incluido ⚡',
  ].join('\n');
}

function getPriceListMessage() {
  return [
    '✨ **PLAN VOUCHERS - YAPEXPRESS** ✨',
    '',
    '🗓️ **7 días** — S/ 5',
    '🗓️ **15 días** — S/ 10',
    '🗓️ **30 días** — S/ 15',
    '',
    '💯 **Bot operativo las 24/7**',
    '',
    '🎉 **Vouchers disponibles:** Yape, Plin, Bim, Sip, Agora, Lemon, Prexpe, BCP, BBVA, Interbank, Scotiabank, Ripley, Falabella y Caja Arequipa.',
    '',
    'Realiza el pago según el plan que elijas y envíame el comprobante por este chat ✅',
  ].join('\n');
}

function getCreditsListMessage() {
  return [
    '✨ **VENTA DE CRÉDITOS - YAPEXPRESS** ✨',
    '',
    '🟡 **50 créditos** — S/ 50',
    '🟡 **100 créditos** — S/ 95  (Ahorras 5%)',
    '🟡 **200 créditos** — S/ 180  (Ahorras 10%)',
    '🟡 **500 créditos** — S/ 400  (Ahorras 20%)',
    '',
    'Realiza el pago según la cantidad que elijas y envíame el comprobante por este chat ✅',
  ].join('\n');
}

module.exports = {
  XPRESS_BOT_USERNAME,
  APK_FILE,
  SERVICES,
  getTokenMessage,
  getRechargeText,
  getPriceApp,
  getPriceListMessage,
  getCreditsListMessage,
};
