const TelegramBot = require('node-telegram-bot-api');
const TOKEN = process.env.TELEGRAM_TOKEN;
const ADMIN = 5350498285;
const WALLET = "01210111960";
const BINANCE = "570980785";
const PHOTO_URL = "https://i.postimg.cc/fbJj2Vvd/IMG-20261213-102758-019.jpg";
const ID_PHOTO_URL = "https://i.postimg.cc/3N1T4nNn/Screenshot-2026-12-13-21-08-32-596-com-google-android-googlequicksearchbox.jpg";
const CASH = {"30UC":40,"60UC":55,"325UC":280,"660UC":570,"1800UC":1425};
const USDT = {"30UC":"0.70","60UC":"1","325UC":"5","660UC":"10.1","1800UC":"25.3"};
let state = { auto_mode: true, bot_enabled: true, maintenance_until: null };
let data = {};
function nowCairo(){ return new Date(new Date().toLocaleString("en-US",{timeZone:"Africa/Cairo"})); }
function fmtLeft(ms){ let s=Math.max(0,Math.floor(ms/1000)); let h=Math.floor(s/3600), m=Math.floor((s%3600)/60); return h>0?`${h} ساعة و ${m} دقيقة`:`${m} دقيقة`; }
function getClosure(){
  let now = nowCairo();
  if(!state.bot_enabled) return {closed:true, reason:"manual", left:null};
  if(state.maintenance_until && now < state.maintenance_until) return {closed:true, reason:"maintenance", left: state.maintenance_until - now};
  if(!state.auto_mode) return {closed:false};
  if(now.getHours()<9){ let open=new Date(now); open.setHours(9,0,0,0); return {closed:true, reason:"night", left: open-now}; }
  if(now.getHours()>=23){ let open=new Date(now); open.setDate(open.getDate()+1); open.setHours(9,0,0,0); return {closed:true, reason:"night", left: open-now}; }
  return {closed:false};
}
function closedText(){
  let c=getClosure(); let t="مرحبًا بك في TAHAWY STORE\n\nهام: مواعيد العمل من 9 صباحًا حتى 11 مساءً\n\nنعتذر، جارٍ العمل على التطوير لتقديم خدمة أفضل لك\n";
  if(c.left) t+=`\n⏳ باقي: ${fmtLeft(c.left)}\n`;
  return t+"\nيرجى المحاولة مرة أخرى بعد قليل.";
}
function adminStatus(){
  let c=getClosure();
  if(!state.bot_enabled) return "🔴 متوقف نهائي";
  if(state.maintenance_until && nowCairo()<state.maintenance_until) return `🟡 صيانة - المتبقي: ${fmtLeft(state.maintenance_until-nowCairo())}`;
  if(c.closed && c.reason==="night") return `🔴 متوقف - خارج مواعيد العمل - باقي: ${fmtLeft(c.left)}`;
  if(!state.auto_mode) return "🟣 يدوي - يعمل 24 ساعة";
  return "🟢 يعمل تلقائي";
}
function adminMarkup(){ return { reply_markup: { inline_keyboard: [
  [{text:"🟢 تفعيل الاوتوماتيكي", callback_data:"adm_auto_on"}],
  [{text:"🟣 إيقاف الاوتوماتيكي - 24 ساعة", callback_data:"adm_auto_off"}],
  [{text:"🟡 20 دقيقة صيانة", callback_data:"adm_maintenance_20"}],
  [{text:"🔴 إيقاف البوت نهائي", callback_data:"adm_bot_off"}],
  [{text:"🟢 تشغيل البوت", callback_data:"adm_bot_on"}],
]}}; }
const tbot = new TelegramBot(TOKEN, {polling:true});
async function sendAdminPanel(text="لوحة تحكم البوت"){
  try{ await tbot.sendMessage(ADMIN, `${text}\n\n${adminStatus()}\n📍 التوقيت: مدينة العلمين`, adminMarkup()); }catch(e){ console.log(e.message); }
}
function showPkgs(chatId){
  let t="مرحبًا بك في TAHAWY STORE\n\nهام: مواعيد العمل من 9 صباحًا حتى 11 مساءً\n\nشحن سريع وآمن\n\nاختر الباقة:";
  tbot.sendPhoto(chatId, PHOTO_URL, {caption:t, reply_markup:{inline_keyboard:[
    [{text:"🎮 30UC - 40ج", callback_data:"pkg_30UC"},{text:"🎮 60UC - 55ج", callback_data:"pkg_60UC"}],
    [{text:"🔥 325UC - 280ج", callback_data:"pkg_325UC"},{text:"💎 660UC - 570ج", callback_data:"pkg_660UC"}],
    [{text:"👑 1800UC - 1425ج", callback_data:"pkg_1800UC"}]
  ]}}).catch(()=> tbot.sendMessage(chatId,t));
}
async function sendAdminOrder(uid){
  let d=data[uid]; if(!d) return;
  let cap=`🆕 طلب جديد - تليجرام 🔵\n🎮 الباقة: ${d.pkg}\n👤 الاسم: ${d.name}\n🆔 اليوزر: ${d.user||"-"}\n🔢 ID ببجي: ${d.pubg}\n💳 الدفع: ${d.method}\n📱 الرقم اللي حول منه: ${d.sender||"-"}`;
  let kb={inline_keyboard:[[{text:"✅ نعم تم الشحن", callback_data:`confirm_${uid}`}],[{text:"❌ رفض", callback_data:`reject_${uid}`}]]};
  await tbot.sendMessage(ADMIN,cap,{reply_markup:{inline_keyboard:kb}});
  sendAdminPanel("لوحة تحكم البوت");
}
tbot.onText(/\/start/, (msg)=>{
  if(msg.from.id===ADMIN){ sendAdminPanel(); return; }
  if(getClosure().closed){ tbot.sendMessage(msg.chat.id, closedText()); return; }
  data[msg.from.id]={step:"start", name:msg.from.first_name, user:msg.from.username};
  showPkgs(msg.chat.id);
});
tbot.onText(/\/admin/, (msg)=>{ if(msg.from.id===ADMIN) sendAdminPanel(); });
tbot.on('callback_query', async (q)=>{
  let uid=q.from.id; let d=q.data; tbot.answerCallbackQuery(q.id).catch(()=>{});
  if(d.startsWith("adm_")){
    if(uid!==ADMIN) return;
    if(d==="adm_auto_on"){ state.auto_mode=true; state.bot_enabled=true; state.maintenance_until=null; }
    if(d==="adm_auto_off"){ state.auto_mode=false; state.bot_enabled=true; state.maintenance_until=null; }
    if(d==="adm_maintenance_20"){ state.maintenance_until=new Date(Date.now()+20*60*1000); state.bot_enabled=true; }
    if(d==="adm_bot_off"){ state.bot_enabled=false; state.maintenance_until=null; }
    if(d==="adm_bot_on"){ state.bot_enabled=true; state.auto_mode=false; state.maintenance_until=null; }
    sendAdminPanel("تم التحديث ✅"); return;
  }
  if(d.startsWith("pkg_")){ data[uid]={...(data[uid]||{}), pkg:d.replace("pkg_",""), name:q.from.first_name, user:q.from.username}; tbot.sendMessage(q.message.chat.id,"✅ اخترت "+d.replace("pkg_","")+"\nاختر طريقة الدفع:",{reply_markup:{inline_keyboard:[[{text:"💳 محفظة كاش", callback_data:"pay_cash"},{text:"🟡 Binance", callback_data:"pay_binance"}]]}}); return; }
  if(d==="pay_cash"||d==="pay_binance"){ data[uid].method=d==="pay_cash"?"cash":"binance"; data[uid].step="id"; tbot.sendPhoto(q.message.chat.id, ID_PHOTO_URL, {caption:"اكتب ID الخاص بيك"}).catch(()=> tbot.sendMessage(q.message.chat.id,"اكتب ID الخاص بيك")); return; }
  if(d.startsWith("confirm_")||d.startsWith("reject_")){
    let target=d.split("_")[1]; let isConfirm=d.startsWith("confirm_");
    tbot.sendMessage(target, isConfirm?"🎉 مبروووك تم الشحن 🎉\nشكرا لانتظارك 🙏❤️":"❌ تم الرفض 😔 تواصل مع الدعم 🛟");
    delete data[target]; sendAdminPanel(isConfirm?"✅ تم الشحن":"تم الرفض"); return;
  }
  if(d==="main"){ showPkgs(q.message.chat.id); return; }
});
tbot.on('message', async (msg)=>{
  if(!msg.text || msg.text.startsWith("/")) return;
  if(msg.from.id===ADMIN) return;
  let d=data[msg.from.id]; if(!d) return;
  if(getClosure().closed){ tbot.sendMessage(msg.chat.id, closedText()); return; }
  if(d.step==="id"){ d.pubg=msg.text; d.step="transfer";
    if(d.method==="cash") tbot.sendMessage(msg.chat.id,`💸 حول ${CASH[d.pkg]} جنيه\n💳 محفظة: ${WALLET}\n\nابعت اسكرين التحويل والرقم اللي حولت منه 👇`);
    else tbot.sendMessage(msg.chat.id,`💸 حول ${USDT[d.pkg]} USDT\n🟡 Binance: ${BINANCE}\n\nابعت اسكرين التحويل 👇`);
    return;
  }
  if(d.step==="transfer"){ d.sender=msg.text; d.step="wait"; sendAdminOrder(msg.from.id); tbot.sendMessage(msg.chat.id,"⏳ تم استلام طلبك وجاري مراجعة البيانات 🔍\n⏱️ من 1 الي 10 دقائق"); return; }
});
console.log("Telegram Bot Started");