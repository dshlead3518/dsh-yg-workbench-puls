// 橙长台 · 局域网同步服务（由 DSH 插件 dsh-yg-workbench-puls 启动）
// 独立 node 进程运行，使用 DSH 自带 node.exe，已在 Windows 防火墙放行「私有网络」入站
import { createServer } from 'node:http'
import { createSocket } from 'node:dgram'
import { hostname, homedir } from 'node:os'
import { readFile, appendFile, mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readData, writeData, mergeData } from './index.js'

const PORT = Number(process.env.WORKBENCH_SYNC_PORT || 17890)
const DISCOVERY_PORT = Number(process.env.WORKBENCH_DISCOVERY_PORT || 17891)
const ROOT = dirname(fileURLToPath(import.meta.url))
const LOG_DIR = join(homedir(), '.dsh', 'workbench-plus')
const LOG_FILE = join(LOG_DIR, 'sync-server.log')

async function log(msg) {
  try {
    await mkdir(LOG_DIR, { recursive: true })
    await appendFile(LOG_FILE, `${new Date().toISOString()} ${msg}\n`, 'utf8')
  } catch {}
}

function setBaseHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Cache-Control', 'no-store')
}

async function readBody(req) {
  try {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  } catch { return {} }
}

async function handleData(req, res) {
  if (req.method === 'POST') {
    const body = await readBody(req)
    if (body && body.data && typeof body.data === 'object') {
      const disk = await readData()
      const merged = mergeData(disk, body.data, body.deleted || {})
      const ok = await writeData(merged)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ ok, data: merged }))
      return
    }
    res.statusCode = 400
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: false, error: 'bad payload' }))
    return
  }
  const fresh = await readData()
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify({ ok: true, data: fresh }))
}

const server = createServer(async (req, res) => {
  setBaseHeaders(res)
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return }
  try {
    const u = new URL(req.url || '/', 'http://localhost')
    const p = u.pathname
    if (p === '/ping' || p === '/workbench/ping') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ ok: true, service: 'OrangeDesk Sync', port: PORT, time: Date.now() }))
      return
    }
    if (p === '/workbench/api/data' || p === '/api/data') {
      await handleData(req, res)
      return
    }
    if (p === '/' || p === '/workbench' || p === '/workbench/') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(await readFile(join(ROOT, 'public', 'index.html'), 'utf8'))
      return
    }
    if (p === '/workbench/icon.png') {
      res.setHeader('Content-Type', 'image/png')
      res.end(await readFile(join(ROOT, 'public', 'icon.png')))
      return
    }
    res.statusCode = 404
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: false, error: 'not found' }))
  } catch (e) {
    await log('request failed: ' + (e?.stack || e?.message || e))
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: false, error: 'internal error' }))
  }
})

server.on('error', async (e) => {
  if (e?.code === 'EADDRINUSE') {
    await log('port ' + PORT + ' already in use; exiting')
    process.exit(0)
  }
  await log('server error: ' + (e?.message || e))
})

server.listen(PORT, '0.0.0.0', () => {
  log('LAN sync listening on 0.0.0.0:' + PORT)
  console.log('[OrangeDesk Sync] listening on 0.0.0.0:' + PORT)
})

// UDP 自动发现：手机在局域网广播 ORANGEDESK_DISCOVER，这里回自己的 IP 和同步端口
const discovery = createSocket({ type: 'udp4', reuseAddr: true })
discovery.on('error', async (e) => {
  await log('discovery socket error: ' + (e?.message || e))
})
discovery.on('message', (buf, rinfo) => {
  try {
    const text = buf.toString('utf8')
    if (!text.includes('ORANGEDESK')) return
    const reply = JSON.stringify({
      ok: true,
      service: 'OrangeDesk Sync',
      port: PORT,
      host: hostname(),
      time: Date.now()
    })
    discovery.send(Buffer.from(reply, 'utf8'), rinfo.port, rinfo.address, (err) => {
      if (err) log('discovery reply failed: ' + (err?.message || err))
    })
  } catch {}
})
discovery.bind(DISCOVERY_PORT, '0.0.0.0', () => {
  log('UDP discovery listening on 0.0.0.0:' + DISCOVERY_PORT)
  console.log('[OrangeDesk Sync] discovery on udp:' + DISCOVERY_PORT)
})