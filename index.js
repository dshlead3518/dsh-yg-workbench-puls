import { homedir } from 'node:os'
import { join } from 'node:path'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'

export const name = 'dsh-yg-workbench-puls'
export const inject = ['webServer']

const DATA_DIR = join(homedir(), '.dsh', 'workbench-plus')
const DATA_FILE = join(DATA_DIR, 'data.json')

const DEFAULT_DATA = {
  caps: { time: 0, attention: 0, health: 0, credit: 0, work: 0 },
  checkins: [],
  projects: [],
  logs: [],
  works: [],
  tasks: [],
  plan: {}, planNotes: {}, planOpen: {},
  onboarded: false, credit: null
}

async function readData() {
  try {
    if (existsSync(DATA_FILE)) {
      const raw = await readFile(DATA_FILE, 'utf8')
      return JSON.parse(raw)
    }
  } catch (e) {
    console.error('[dsh-yg-workbench-puls] read data failed:', e?.message || e)
  }
  return structuredClone(DEFAULT_DATA)
}

async function writeData(data) {
  try {
    await mkdir(DATA_DIR, { recursive: true })
    await writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8')
    return true
  } catch (e) {
    console.error('[dsh-yg-workbench-puls] write data failed:', e?.message || e)
    return false
  }
}

async function readBody(req) {
  try {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  } catch {
    return {}
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

export async function apply(ctx) {
  const data = await readData()

  // [FIX 2026-12-10] 退出时不再用启动内存快照覆盖磁盘（作品/记录被回退的根因）。磁盘为准。
  ctx.effect(() => async () => {
    // no-op: 保留 effect 注册以维持生命周期，但不写回陈旧的 data
  })

  ctx.webServer.register({
    kind: 'route',
    match: 'exchange',
    method: 'GET',
    path: '/workbench',
    handler: async (_req, res) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      const html = await readFile(new URL('./public/index.html', import.meta.url), 'utf8')
      res.end(html)
    }
  })

  ctx.webServer.register({
    kind: 'route',
    match: 'exchange',
    method: 'GET',
    path: '/workbench/icon.png',
    handler: async (_req, res) => {
      res.setHeader('Content-Type', 'image/png')
      res.end(await readFile(new URL('./public/icon.png', import.meta.url)))
    }
  })

  ctx.webServer.register({
    kind: 'route',
    match: 'exchange',
    method: 'GET',
    path: '/workbench/api/data',
    handler: async (_req, res) => {
      const fresh = await readData()
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ ok: true, data: fresh }))
    }
  })

  ctx.webServer.register({
    kind: 'route',
    match: 'exchange',
    method: 'POST',
    path: '/workbench/api/data',
    handler: async (req, res) => {
      const body = await readBody(req)
      if (body && body.data && typeof body.data === 'object') {
        // [FIX 2026-12-10] 以磁盘最新数据为底，与提交数据并集合并（works/logs/checkins/projects/tasks 只增不减），避免前端旧 localStorage 全量覆盖导致丢失
        const disk = await readData()
        const MERGE_KEYS = ['works','logs','checkins','projects','tasks','todos','notes','caps']
        const merged = { ...disk }
        for (const k of MERGE_KEYS) {
          const a = Array.isArray(disk[k]) ? disk[k] : []
          const b = Array.isArray(body.data[k]) ? body.data[k] : []
          const byId = new Map()
          for (const item of a) { const key = (item && (item.id||item.date||JSON.stringify(item))) || JSON.stringify(item); byId.set(key, item) }
          for (const item of b) { const key = (item && (item.id||item.date||JSON.stringify(item))) || JSON.stringify(item); if (!byId.has(key)) byId.set(key, item) }
          merged[k] = [...byId.values()]
        }
        for (const k of Object.keys(body.data)) {
          if (MERGE_KEYS.includes(k)) continue
          if (k === 'plan' || k === 'planNotes' || k === 'credit' || k === 'onboarded' || k === 'planOpen') { merged[k] = body.data[k] }
        }
        const ok = await writeData(merged)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ok, data: merged }))
        return
      }
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ ok: false, error: 'bad payload' }))
    }
  })

  ctx.webServer.register({
    kind: 'route',
    match: 'exchange',
    method: 'GET',
    path: '/dsh-yg-workbench-puls/beat',
    handler: async (_req, res) => {
      res.statusCode = 204
      res.end()
    }
  })

  ctx.tools.register({
    name: 'workbench',
    description: '橙长台 · OrangeDesk — 五资本打分/打卡/项目/记录/作品/30天计划读写（数据存本地 ~/.dsh/workbench-plus/data.json）',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['summary', 'raw', 'write', 'checkin', 'log', 'work', 'project'] },
        payload: { type: 'object' }
      },
      required: ['action']
    },
    execute: async (args) => {
      const action = args?.action || 'summary'

      if (action === 'raw') {
        return readData()
      }

      if (action === 'write') {
        const ok = await writeData(args?.payload?.data || {})
        return { ok }
      }

      if (action === 'checkin') {
        const d = today()
        if (!data.checkins.includes(d)) data.checkins.push(d)
        data.checkins.sort()
        const ok = await writeData(data)
        return { ok, checkins: data.checkins }
      }

      if (action === 'log') {
        const p = args?.payload || {}
        data.logs.unshift({ id: p.id || ('log' + Date.now()), date: p.date || today(), title: p.title || '', text: p.text || '' })
        const ok = await writeData(data)
        return { ok, logs: data.logs }
      }

      if (action === 'work') {
        const p = args?.payload || {}
        data.works.unshift({ id: p.id || ('work' + Date.now()), date: p.date || today(), title: p.title || '', type: p.type || '作品' })
        const ok = await writeData(data)
        return { ok, works: data.works }
      }

      if (action === 'project') {
        const p = args?.payload || {}
        const item = { id: p.id || ('proj' + Date.now()), name: p.name || '', status: p.status || 'idea', today: p.today || '', output: p.output || '', artifact: p.artifact || '', notes: p.notes || '', goal: p.goal || '' }
        const i = data.projects.findIndex(x => x.id === item.id)
        if (i >= 0) data.projects[i] = item
        else data.projects.unshift(item)
        const ok = await writeData(data)
        return { ok, projects: data.projects }
      }

      const sum = { checkins: data.checkins.length, projects: data.projects.length, logs: data.logs.length, works: data.works.length, caps: data.caps }
      return sum
    }
  })
}