const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        executablePath: '/opt/render/.cache/puppeteer/chrome/linux-146.0.7680.31/chrome-linux/chrome',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
    }
});

client.on('qr', (qr) => {
    console.log('QR_RECEIVED');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('Client is ready!');
});

client.on('message', async msg => {
    const text = msg.body.toLowerCase().trim();
    if (text === 'السلام عليكم' || text === 'سلام' || text === 'hi' || text === 'menu' || text === 'القائمة') {
        msg.reply('أهلاً بيك في بوت الطحاوي 🤲\n\nاكتب:\n1 - قرآن\n2 - أذكار\n3 - حديث');
    } else if (text === '1' || text === 'قرآن') {
        msg.reply('بسم الله الرحمن الرحيم\nيس والقرآن الحكيم...');
    } else if (text === '2' || text === 'أذكار') {
        msg.reply('أذكار الصباح والمساء: سبحان الله وبحمده 100 مرة');
    } else if (text === '3' || text === 'حديث') {
        msg.reply('قال رسول الله ﷺ: خيركم من تعلم القرآن وعلمه');
    }
});

client.initialize();