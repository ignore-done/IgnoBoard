const WebSocket = require('ws');

// 🌟 核心修改：加大 maxPayload 到 200MB，防止长数据被截断
const wss = new WebSocket.Server({ port: 5001, maxPayload: 200 * 1024 * 1024 });
const clients = new Set();

wss.on('connection', function connection(ws) {
    clients.add(ws);
    console.log('🔗 有新的连接接入通信桥！');

    ws.on('message', function incoming(message) {
        let msgStr = message.toString();
        
        try {
            const data = JSON.parse(msgStr);
            if (data.type === 'PS_SEND_IMAGE') {
                console.log(`📥 收到 PS 图片 (${data.documentName})，长度: ${data.base64.length}，正在转发...`);
            }
        } catch (e) {}

        for (const client of clients) {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(msgStr);
            }
        }
    });

    ws.on('close', () => {
        clients.delete(ws);
        console.log('❌ 一个连接已断开');
    });
});

console.log('🚀 IgnoBoard 通信桥服务已启动: ws://127.0.0.1:5001');