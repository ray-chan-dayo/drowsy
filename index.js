import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import mc from 'minecraft-protocol';

// 設定ファイルのパス
const CONFIG_PATH = path.resolve('config.json');

// デフォルト設定
let config = {
  port: 25565,
  motd: '§6Drowsy§r - Server offline (Click to start)',
  kickMessage: 'サーバーは起動中です。1-2分後に再度接続してください。',
  startCommand: 'node dummy_mc_server.js',
  serverDir: '.'
};

// 設定のロード
if (fs.existsSync(CONFIG_PATH)) {
  try {
    const rawData = fs.readFileSync(CONFIG_PATH, 'utf-8');
    config = { ...config, ...JSON.parse(rawData) };
    console.log('[Drowsy] Configuration loaded successfully.');
  } catch (err) {
    console.error('[Drowsy] Failed to parse config.json, using defaults.', err);
  }
} else {
  console.log('[Drowsy] config.json not found, using default configuration.');
}

console.log('[Drowsy] Current config:', config);

// ダミーサーバーのオプション
const serverOptions = {
  host: '0.0.0.0',
  port: config.port,
  'online-mode': false, // 認証なしで login イベントを発火させる
  version: false,       // dynamic cross-version support を有効化
  motd: config.motd,
  'max-players': 20
};

console.log(`[Drowsy] Starting Minecraft protocol listener on port ${config.port}...`);
let server;
try {
  server = mc.createServer(serverOptions);
} catch (err) {
  console.error('[Drowsy] Failed to create server socket. Is port 25565 already in use?', err);
  process.exit(1);
}

let launchTriggered = false;

// プレイヤー接続（ログイン）を検知
server.on('login', (client) => {
  console.log(`[Drowsy] Connection detected from: ${client.username} (${client.uuid})`);
  
  // プレイヤーをキック
  // Minecraftクライアントが確実にパースできるようにJSON Chatフォーマットで送信
  const kickReason = JSON.stringify({ text: config.kickMessage });
  client.end(kickReason);
  console.log(`[Drowsy] Sent kick message: "${config.kickMessage}"`);

  // キックパケットがソケットからフラッシュされる時間を設けるため、
  // 500ms待ってからサーバーソケットのクローズと起動処理をトリガーします
  setTimeout(() => {
    triggerLaunch();
  }, 500);
});

server.on('error', (err) => {
  console.error('[Drowsy] Socket server error:', err);
});

server.on('listening', () => {
  console.log(`[Drowsy] Listening for Minecraft clients on port ${config.port}`);
});

function triggerLaunch() {
  if (launchTriggered) return;
  launchTriggered = true;

  console.log('[Drowsy] Initiating server socket close...');

  let closed = false;
  
  // サーバーソケットを閉じる
  server.close(() => {
    if (!closed) {
      closed = true;
      console.log('[Drowsy] Socket closed.');
      launchMinecraftServer();
    }
  });

  // ソケットが完全に閉じない場合の2秒タイムアウトフォールバック
  setTimeout(() => {
    if (!closed) {
      closed = true;
      console.warn('[Drowsy] Port close timeout. Forcing Minecraft server launch...');
      launchMinecraftServer();
    }
  }, 2000);
}

function launchMinecraftServer() {
  const cwd = path.resolve(config.serverDir);
  const args = config.startArgs || [];
  console.log(`[Drowsy] Spawning server process: "${config.startCommand}" with args: ${JSON.stringify(args)} in: "${cwd}"`);

  try {
    // 子プロセスを detached モードで起動し、親から切り離す
    const child = spawn(config.startCommand, args, {
      cwd: cwd,
      detached: true,
      stdio: 'ignore'
    });

    child.on('error', (err) => {
      console.error(`[Drowsy] Child process error event: ${err.message}`);
      process.exit(1);
    });

    child.unref();
    console.log('[Drowsy] Subprocess detached successfully.');
    console.log('[Drowsy] Drowsy will exit in 3 seconds to ensure clean process hand-off...');
    setTimeout(() => {
      console.log('[Drowsy] Drowsy exiting now. Goodbye!');
      process.exit(0);
    }, 3000);
  } catch (err) {
    console.error('[Drowsy] Failed to spawn server process:', err);
    process.exit(1);
  }
}
