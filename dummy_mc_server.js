import fs from 'fs';
import path from 'path';
import net from 'net';

const logPath = path.resolve('dummy_server.log');
fs.writeFileSync(logPath, `[Dummy Server] Started at ${new Date().toISOString()}\n`);

console.log('[Dummy Server] Simulating Minecraft Server startup...');

// 25565ポートにバインドしてダミーサーバーを起動。
// Drowsyがポートを正常に解放していることを検証するために、
// 実際にポートでリッスンできるか確認します。
const server = net.createServer((socket) => {
  socket.end('This is a dummy Minecraft server.\n');
});

server.listen(25565, '0.0.0.0', () => {
  const msg = `[Dummy Server] Successfully listening on port 25565. Port handover verified!\n`;
  fs.appendFileSync(logPath, msg);
  console.log(msg.trim());
});

server.on('error', (err) => {
  const msg = `[Dummy Server] Failed to bind to port 25565: ${err.message}\n`;
  fs.appendFileSync(logPath, msg);
  console.error(msg.trim());
  process.exit(1);
});

// 10秒後に自動的に停止する
setTimeout(() => {
  fs.appendFileSync(logPath, `[Dummy Server] Stopping at ${new Date().toISOString()}\n`);
  console.log('[Dummy Server] Stopping.');
  server.close();
  process.exit(0);
}, 10000);
