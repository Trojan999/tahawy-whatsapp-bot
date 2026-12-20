const http = require('http');
http.createServer((req,res)=>{res.end('Bot is running')}).listen(process.env.PORT || 10000);
const TelegramBot = require('node-telegram-bot-api');
const bot = new TelegramBot(process.env.BOT_TOKEN, {polling:true});
const ADMIN_ID = process.env.ADMIN_ID;
let botState = { mode: 'manual', maintenance: false, isOn: true };
let adminPanelId = null;
let orders = {};
const PACKAGES = [
  {id:'insta_follow', name:'1000 متابع انستجرام', price:'100ج'},
  {id:'tiktok_follow', name:'1000 متابع تيك توك', price:'80ج'},
  {id:'tiktok_view', name:'1000 مشاهدة تيك توك', price:'10ج'},
  {id:'insta_like', name:'1000 لايك انستجرام', price:'50ج'},
  {id:'fb_follow', name:'1000 متابع فيسبوك', price:'100ج'},
  {id:'fb_like', name:'1000 لايك فيسبوك', price:'70ج'},
];
async function sendAdminPanel(chatId){
  const text = `⚙️ لوحة تحكم الادمن\n\nحالة البوت: ${botState.isOn?'يعمل':'متوقف'} - ${botState.mode==='auto'?'اوتوماتيكي':'يدوي'} - ${botState.maintenance?'صيانة':'يعمل 24 ساعة'}`;
  const opts = {reply_markup:{inline_keyboard:[
    [{text:'تفعيل الوضع الاوتوماتيكي', callback_data:'set_auto'}],
    [{text:'ايقاف الوضع الاوتوماتيكي', callback_data:'set_manual'}],
    [{text:'صيانة', callback_data:'maintenance_on'}, {text:'انهاء الصيانة', callback_data:'maintenance_off'}],
    [{text:'حالة البوت', callback_data:'status'}],
    [{text:'ايقاف البوت', callback_data:'stop_bot'}, {text:'تشغيل البوت', callback_data:'start_bot'}],
  ]}};
  try{ if(adminPanelId) await bot.deleteMessage(chatId, adminPanelId).catch(()=>{}); }catch(e){}
  const m = await bot.sendMessage(chatId, text, opts);
  adminPanelId = m.message_id;
  try{ await bot.pinChatMessage(chatId, m.message_id).catch(()=>{}); }catch(e){}
}
bot.onText(/\/start/, async (msg)=>{
  if(!botState.isOn) return;
  if(botState.maintenance && String(msg.from.id)!==String(ADMIN_ID)) return bot.sendMessage(msg.chat.id, 'البوت في الصيانة حاليا ⏳');
  const kb = PACKAGES.map(p=>[{text:`${p.name} - ${p.price}`, callback_data:'buy_'+p.id}]);
  kb.push([{text:'💬 تواصل مع الدعم', callback_data:'support'}]);
  await bot.sendMessage(msg.chat.id, 'اهلا بيك في طحاوي ستور 👋\nاختر الباقة:', {reply_markup:{inline_keyboard:kb}});
});
bot.onText(/\/admin/, async (msg)=>{
  if(String(msg.from.id)!==String(ADMIN_ID)) return;
  await sendAdminPanel(msg.chat.id);
});
bot.on('callback_query', async (q)=>{
  const data = q.data; const chatId = q.message.chat.id; const userId = q.from.id;
  await bot.answerCallbackQuery(q.id).catch(()=>{});
  if(data.startsWith('buy_')){
    const pkg = PACKAGES.find(p=>p.id===data.replace('buy_',''));
    orders[userId] = {pkg, step:'wait_link'};
    return bot.sendMessage(chatId, `اخترت: ${pkg.name} - ${pkg.price}\n\nابعت اليوزر / الرابط:`);
  }
  if(data==='support') return bot.sendMessage(chatId, 'للدعم كلم الادمن: @tahawy_store');
  if(String(userId)!==String(ADMIN_ID)) return;
  if(data==='set_auto'){ botState.mode='auto'; return sendAdminPanel(chatId); }
  if(data==='set_manual'){ botState.mode='manual'; return sendAdminPanel(chatId); }
  if(data==='maintenance_on'){ botState.maintenance=true; return sendAdminPanel(chatId); }
  if(data==='maintenance_off'){ botState.maintenance=false; return sendAdminPanel(chatId); }
  if(data==='stop_bot'){ botState.isOn=false; return sendAdminPanel(chatId); }
  if(data==='start_bot'){ botState.isOn=true; return sendAdminPanel(chatId); }
  if(data==='status'){ await bot.sendMessage(chatId, `حالة البوت: ${botState.isOn?'يعمل':'متوقف'} - ${botState.mode} - صيانة: ${botState.maintenance?'نعم':'لا'}`); return sendAdminPanel(chatId); }
  if(data.startsWith('confirm_')){
    const orderId = data.replace('confirm_',''); const o = orders[orderId];
    if(!o) return;
    await bot.sendMessage(o.userId, 'تم اتمام المعاملة بنجاح ✅\nشكرا لثقتك في طحاوي ستور ❤️');
    await bot.sendMessage(chatId, 'تم التأكيد ✅'); delete orders[orderId]; return sendAdminPanel(chatId);
  }
  if(data.startsWith('reject_')){
    const orderId = data.replace('reject_',''); const o = orders[orderId];
    if(o) await bot.sendMessage(o.userId, 'لم يتم الشحن، تواصل مع الدعم ❌');
    delete orders[orderId]; return sendAdminPanel(chatId);
  }
});
bot.on('message', async (msg)=>{
  if(!msg.text && !msg.photo) return;
  if(msg.text && msg.text.startsWith('/')) return;
  const userId = msg.from.id; const o = orders[userId]; if(!o) return;
  if(o.step==='wait_link'){
    o.link = msg.text; o.step='wait_receipt'; o.userId=userId;
    return bot.sendMessage(msg.chat.id, `تمام، اليوزر: ${msg.text}\n\nدلوقتي ابعت سكرين شوت التحويل:\n\nفودافون كاش: 01000000000`);
  }
  if(o.step==='wait_receipt' && msg.photo){
    o.step='done'; const orderId = String(userId); orders[orderId]=o;
    const caption = `📦 طلب جديد\n\nالباقة: ${o.pkg.name}\nالسعر: ${o.pkg.price}\nاليوزر/الرابط: ${o.link}\nالعميل: @${msg.from.username||'بدون يوزر'} - ${userId}`;
    await bot.sendPhoto(ADMIN_ID, msg.photo[msg.photo.length-1].file_id, {caption, reply_markup:{inline_keyboard:[[{text:'✅ نعم تم الشحن', callback_data:'confirm_'+orderId}],[{text:'❌ لا لم يتم الشحن', callback_data:'reject_'+orderId}]]}});
    await bot.sendMessage(msg.chat.id, 'تم استلام طلبك ✅\nجاري المراجعة وسيتم الشحن قريبا ⏳');
    return sendAdminPanel(ADMIN_ID);
  }
});
console.log('Bot is running');