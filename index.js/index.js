const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const ADMIN = '201204030139@c.us';
const WALLET = '01210111960';
const BINANCE = '570980785';
const PACKS = {
  '1': { name: '30UC', cash: 40, usdt: '0.70' },
  '2': { name: '60UC', cash: 55, usdt: '1' },
  '3': { name: '325UC', cash: 280, usdt: '5' },
  '4': { name: '660UC', cash: 570, usdt: '10.1' },
  '5': { name: '1800UC', cash: 1425, usdt: '25.3' },
};
let users = {};
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] }
});
client.on('qr', qr => {
  console.log('QR CODE - اعمله سكان من الواتساب:');
  qrcode.generate(qr, { small: true });
});
client.on('ready', () => console.log('Bot is ready!'));
client.on('message', async msg => {
  if (msg.from === 'status@broadcast') return;
  const chat = await msg.getChat();
  const id = msg.from;
  const text = msg.body.trim();
  if (text.toLowerCase() === 'هاي' || text.toLowerCase() === 'hi' || text === 'start') {
    users[id] = { step: 'pack' };
    return chat.sendMessage(`مرحباً بيك في TAHAWY STORE 🔥\n\nمواعيد العمل من 9 صباحاً لـ 11 مساءً\n\nاختار الباقة برقمها:\n1 - 30UC - 40ج\n2 - 60UC - 55ج\n3 - 325UC - 280ج\n4 - 660UC - 570ج\n5 - 1800UC - 1425ج`);
  }
  if (!users[id]) return;
  let u = users[id];
  if (u.step === 'pack' && PACKS[text]) {
    u.pack = PACKS[text];
    u.step = 'id';
    return chat.sendMessage(`✅ اخترت ${u.pack.name} 🎮\n\nابعت الـ ID بتاع ببجي 👇`);
  }
  if (u.step === 'id') {
    u.pubg = text;
    u.step = 'pay';
    return chat.sendMessage(`اكتب طريقة الدفع:\n- اكتب *كاش* للدفع فودافون كاش\n- اكتب *بينانس* للدفع Binance`);
  }
  if (u.step === 'pay') {
    if (text.includes('كاش')) {
      u.method = 'cash';
      u.step = 'sender';
      return chat.sendMessage(`💸 حول ${u.pack.cash} جنيه\n💳 محفظة: ${WALLET}\n\nبعد التحويل ابعت سكرين التحويل + الرقم اللي حولت منه 👇`);
    }
    if (text.includes('بينانس')) {
      u.method = 'binance';
      u.step = 'sender';
      return chat.sendMessage(`💸 حول ${u.pack.usdt} USDT\n🟡 Binance ID: ${BINANCE}\n\nامشي بالـ ID بس، متحولش على عنوان\nبعد التحويل ابعت سكرين التحويل 👇`);
    }
    return chat.sendMessage(`اكتب *كاش* او *بينانس*`);
  }
  if (u.step === 'sender') {
    u.sender = text;
    u.step = 'wait';
    await client.sendMessage(ADMIN, `🆕 طلب جديد 🆕\n🎮 الباقة: ${u.pack.name}\n🔢 ID ببجي: ${u.pubg}\n💳 الدفع: ${u.method}\n📱 الرقم: ${text}\n👤 من: ${id}`);
    delete users[id];
    return chat.sendMessage(`⏳ تم استلام طلبك وجاري المراجعة 🔍\n⏱️ من 1 لـ 10 دقايق كحد أقصى`);
  }
});
client.on('message', async msg => {
  if (msg.hasMedia && users[msg.from]?.step === 'sender') {
    let u = users[msg.from];
    const media = await msg.downloadMedia();
    await client.sendMessage(ADMIN, media, { caption: `🆕 طلب جديد 🆕\n🎮 ${u.pack.name}\n🔢 ID: ${u.pubg}\n💳 ${u.method}` });
    delete users[msg.from];
    await msg.reply(`⏳ تم استلام الاسكرين وجاري المراجعة 🔍`);
  }
});
client.initialize();
