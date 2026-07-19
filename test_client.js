import mc from 'minecraft-protocol';

console.log('[Test Client] Connecting to localhost:25565...');

const client = mc.createClient({
  host: 'localhost',
  port: 25565,
  username: 'DrowsyTestPlayer',
  skipValidation: true // オフラインモードで接続
});

client.on('state', (state) => {
  console.log('[Test Client] State changed to:', state);
});

client.on('disconnect', (packet) => {
  console.log('[Test Client] Received disconnect packet.');
  console.log('[Test Client] Raw disconnect reason:', packet.reason);
  try {
    const reasonObj = JSON.parse(packet.reason);
    console.log('[Test Client] Kick reason text:', reasonObj.text || reasonObj);
  } catch {
    console.log('[Test Client] Kick reason text:', packet.reason);
  }
  process.exit(0);
});

client.on('end', () => {
  console.log('[Test Client] Connection ended (end event).');
  process.exit(0);
});

client.on('error', (err) => {
  console.error('[Test Client] Error occurred:', err);
  process.exit(1);
});

// 10秒経っても何も起きない場合はタイムアウト
setTimeout(() => {
  console.error('[Test Client] Timeout: No response from Drowsy in 10 seconds.');
  process.exit(1);
}, 10000);
