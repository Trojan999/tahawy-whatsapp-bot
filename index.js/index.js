const http = require('http');
http.createServer((req,res)=>{res.end('Bot is running')}).listen(process.env.PORT || 10000);