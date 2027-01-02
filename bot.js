const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { NewMessage, NewCallbackQuery } = require('telegram/events');
const { Button } = require('telegram/tl/custom/button');
const { Logger } = require('telegram/extensions');
const path = require('path');
const fs = require('fs');

const {
  APK_FILE,
  getTokenMessage,
  getPriceApp,
  getRechargeText,
  getPriceListMessage,
  getCreditsListMessage,
  SERVICES,
  XPRESS_BOT_USERNAME,
} = require('./utils/constants.js');
const { banUser, unbanUser, isBanned } = require('./services/banned');
const { crearTokenAutocompletado, crearEnlaceVouchers } = require('./services/query');

const apiId = Number(process.env.TELEGRAM_API_ID);
const apiHash = process.env.TELEGRAM_API_HASH;
const stringSession = new StringSession(process.env.TELEGRAM_SESSION || '');
const resourcesPath = path.join(process.cwd(), 'resources');
const TOKEN_COMMAND_REGEX = /^\/token(?:\s+(\d+))?$/i;
const SIGNAL_RECHARGE_REGEX =
  /^hola,\s*quiero recargar\s+([1-9]\d{0,8})\s+creditos en signal por s\/\s*((?:[1-9]\d{0,7}|0)(?:[.,]\d{1,2})?)\.?$/;

if (!apiId || !apiHash || !process.env.TELEGRAM_SESSION) {
  throw new Error('Faltan variables TELEGRAM_API_ID, TELEGRAM_API_HASH o TELEGRAM_SESSION');
}

let clientInstance = null;
let currentUserId = null;

const duplicateMessages = new Map();
const DUPLICATE_WINDOW_MS = 4000;

function normalizeText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getCommandKey(normalized) {
  const parts = normalized.split(/\s+/);
  if (parts.length > 1) return null;
  return parts[0];
}

function shouldBlockDuplicate(senderId, text) {
  const normalized = normalizeText(text);
  if (!senderId || !normalized) return false;

  const now = Date.now();
  const last = duplicateMessages.get(senderId);

  if (last && last.text === normalized && now - last.at < DUPLICATE_WINDOW_MS) {
    return true;
  }

  duplicateMessages.set(senderId, { text: normalized, at: now });
  return false;
}

function cleanupDuplicateMessages() {
  const now = Date.now();
  for (const [senderId, value] of duplicateMessages.entries()) {
    if (now - value.at > DUPLICATE_WINDOW_MS * 3) {
      duplicateMessages.delete(senderId);
    }
  }
}

function normalizeResponse(response) {
  if (!response) return [];
  if (typeof response === 'string') return [{ text: response }];
  if (Array.isArray(response)) return response;
  return [response];
}

function getResponseConfig(text) {
  const normalized = normalizeText(text);
  const command = getCommandKey(normalized);

  const recharge = SIGNAL_RECHARGE_REGEX.exec(normalized);
  if (recharge && Number(recharge[2].replace(',', '.')) > 0) {
    const [, credits, amount] = recharge;
    return [{ image: 'qr_text.jpg' }, { text: getRechargeText(credits, amount) }];
  }

  if (normalized.includes('informacion de la aplicacion yape')) {
    return [{ image: 'qr_text.jpg' }, { text: getPriceApp() }];
  }

  if (normalized.includes('adquirir el plan de vouchers')) {
    return [{ image: 'qr_text.jpg' }, { text: getPriceListMessage() }];
  }

  if (normalized.includes('comprar creditos')) {
    return [{ image: 'qr_text.jpg' }, { text: getCreditsListMessage() }];
  }

  if (command === '/info') {
    const service = SERVICES[0];
    return [{ image: service.img, text: service.message.join('\n') }];
  }

  if (command === '/apk') {
    return [
      {
        file: APK_FILE,
        text: [
          '📱 **DESCARGA DE APK - ANDROID**',
          '',
          'Aquí puedes descargar la aplicación.',
          '',
          '⚠️ ¿Sale una advertencia al instalar?',
          'Click "Más detalles" → "Instalar de todas formas" ✅',
        ].join('\n'),
      },
    ];
  }

  if (command === '/pagar' || command === '/qr') {
    return [
      {
        image: 'qr_text.jpg',
        text: [],
      },
    ];
  }

  return null;
}

function resolveResourcePath(filePath) {
  return path.isAbsolute(filePath) ? filePath : path.join(resourcesPath, filePath);
}

async function getInputChat(event) {
  return event.inputChat || (await event.getInputChat());
}

async function sendNormalizedResponse(client, inputChat, response) {
  const messages = normalizeResponse(response);

  for (const msg of messages) {
    const text = typeof msg.text === 'string' ? msg.text.trim() : '';
    const image = typeof msg.image === 'string' ? msg.image.trim() : '';
    const video = typeof msg.video === 'string' ? msg.video.trim() : '';
    const file = typeof msg.file === 'string' ? msg.file.trim() : '';

    const media = image || video || file;

    if (media) {
      const filePath = resolveResourcePath(media);

      if (fs.existsSync(filePath)) {
        await client.sendFile(inputChat, {
          file: filePath,
          caption: text || undefined,
          parseMode: 'markdown',
        });
        continue;
      }
    }

    if (text) {
      await client.sendMessage(inputChat, { message: text, parseMode: 'markdown' });
    }
  }
}

// Envía la respuesta configurada para el mensaje
async function dispatchContentCommand(event, message, { deleteAfter = false } = {}) {
  const response = getResponseConfig(message.message);
  if (!response) return false;

  const inputChat = await getInputChat(event);
  if (!inputChat) return false;

  await sendNormalizedResponse(clientInstance, inputChat, response);

  if (deleteAfter) {
    await message.delete({ revoke: true });
  }

  return true;
}

// ── Comandos exclusivos del dueño
const OWNER_COMMANDS = [
  {
    match: (n) => /^\/activate(?:\s|$)/i.test(n),
    deleteMessage: true,
    handle: async ({ client, event, chatId, normalized }) => {
      const args = normalized.match(/^\/activate(?:\s+(\d+))?$/i);
      const days = Number(args?.[1] ?? 7);
      if (!args || !Number.isSafeInteger(days) || days < 1) throw new Error('Uso: /activate [días]');
      const inputChat = await getInputChat(event);
      if (!inputChat) return;
      const code = await crearEnlaceVouchers(chatId, days);
      await client.sendMessage(inputChat, {
        message: `✅ ¡Pago confirmado! Activa tus ${days} días de vouchers aquí 👇`,
      });
      await client.sendMessage(inputChat, {
        message: `<a href="https://t.me/${XPRESS_BOT_USERNAME}?start=v_${code}">[Activar plan de vouchers]</a>`,
        parseMode: 'html',
        linkPreview: false,
      });
    },
  },
  {
    match: (n) => n === '/off',
    deleteMessage: true,
    handle: async ({ chatId }) => banUser(chatId),
  },
  {
    match: (n) => n === '/on',
    deleteMessage: true,
    handle: async ({ chatId }) => unbanUser(chatId),
  },
  {
    match: (n) => n === '/id',
    deleteMessage: true,
    handle: async ({ client, event, chatId }) => {
      const inputChat = await getInputChat(event);
      if (!inputChat) return;

      await client.sendMessage(inputChat, {
        message: `ID del usuario: \`${chatId}\``,
        parseMode: 'markdown',
      });
    },
  },
  {
    match: (n) => TOKEN_COMMAND_REGEX.test(n),
    deleteMessage: false,
    handle: async ({ client, event, normalized }) => {
      const tokenMatch = normalized.match(TOKEN_COMMAND_REGEX);
      const days = tokenMatch[1] ? parseInt(tokenMatch[1], 10) : 7;
      const resp = await crearTokenAutocompletado(days);

      const inputChat = await getInputChat(event);
      if (!inputChat) return;

      if (!resp.ok) {
        await client.sendMessage(inputChat, { message: resp.message });
        return;
      }

      await sendNormalizedResponse(client, inputChat, [
        { image: 'auto.png', text: getTokenMessage(days) },
        { text: `\`${resp.data.token}\`` },
      ]);
    },
  },
];

async function handleOwnerCommand(event, message, chatId) {
  const normalized = normalizeText(message.message);
  const command = OWNER_COMMANDS.find((cmd) => cmd.match(normalized));
  if (!command) return false;

  await command.handle({ client: clientInstance, event, chatId, normalized });

  if (command.deleteMessage) {
    await message.delete({ revoke: true });
  }

  return true;
}

async function onOutgoingMessage(event) {
  try {
    if (!clientInstance || !event?.message) return;
    if (!event.isPrivate) return;

    const message = event.message;
    if (!message.message) return;

    const chatId = message?.peerId?.userId ? Number(message.peerId.userId) : null;
    if (!chatId) return;

    if (await handleOwnerCommand(event, message, chatId)) return;

    await dispatchContentCommand(event, message, { deleteAfter: true });
  } catch (error) {
    console.error('[TELEGRAM] Error en handler saliente:', error);
  }
}

async function onNewMessage(event) {
  try {
    if (!clientInstance || !event?.message) return;
    if (!event.isPrivate) return;

    const message = event.message;
    if (!message.message) return;

    const senderId = Number(message.senderId ?? message.fromId?.userId ?? message.peerId?.userId);
    if (!senderId) return;
    if (currentUserId && senderId === currentUserId) return;

    // ── Bloquear baneados ──
    if (isBanned(senderId)) return;

    // ── Flujo normal ──
    if (shouldBlockDuplicate(senderId, message.message)) return;

    const sent = await dispatchContentCommand(event, message, { deleteAfter: false });
    if (sent) cleanupDuplicateMessages();
  } catch (error) {
    console.error('[TELEGRAM] Error en handler:', error);
  }
}

async function startTelegramBot() {
  if (clientInstance) return clientInstance;

  const client = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: Infinity,
    retryDelay: 2000,
    autoReconnect: true,
    timeout: 15,
    requestRetries: 5,
    floodSleepThreshold: 60,
    baseLogger: new Logger('error'),
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[TELEGRAM] Unhandled rejection:', reason);
  });

  await client.connect();

  const me = await client.getMe();
  currentUserId = Number(me.id);
  clientInstance = client;

  client.addEventHandler(onNewMessage, new NewMessage({ incoming: true }));
  client.addEventHandler(onOutgoingMessage, new NewMessage({ outgoing: true }));

  console.log(`[TELEGRAM] Conectado como: ${me.username || 'sin_username'} id: ${currentUserId}`);

  return clientInstance;
}

module.exports = {
  startTelegramBot,
};
