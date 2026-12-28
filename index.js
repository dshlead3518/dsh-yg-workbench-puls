import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync, mkdirSync, appendFileSync, openSync, closeSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-yg-workbench-puls'
export const inject = ['webServer', 'tools', 'systemPrompt']

const WORKBENCH_GUIDE = `【橙长台（workbench）写入规则｜必须遵守】
橙长台不是聊天流水账，也不是读书笔记仓库，只收录“做出来的作品”和由作品带出的学习记录、项目。

一、唯一因果链
先有作品 → 作品经专业判断成立 → 才写学习记录 → 才能建立/更新项目。
没有作品，就没有记录，就没有项目；顺序不能反。
- 作品：必须已经做出来、可交付/可复用/可验证，并且确实解决了实践中某个具体问题，或提供了有重要作用的功能（修好一个故障、省掉一段重复劳动、跑通一个流程、做出能给别人用的内容等）。
- 不算作品：只有想法/计划/学习清单、复述教程、抄来的笔记、半成品、只说不做、没有验证结果的尝试。
- 学习记录：只记录伴随本次作品产生的学习；必须写清做了什么（did）、学到/沉淀了什么可复用方法（learned）、投入时间（minutes），并关联对应作品（workId）。禁止孤立学习笔记、心得、日报式流水账。
- 项目：必须挂靠作品或明确产物；写清项目名、目标、产物（output/artifact）和当前进展。没有作品/产物不立项，不把空想写成项目。

二、作品标准（拿不准时对照这三类）
以下三类产出才算作品：
1. 能实际运行的工具 / 脚本 / 插件 / 小软件。
2. 能复用、已落地的自动化流程 / 监控 / 推送服务。
3. 解决实际问题的方案 / 技能 / 可交付内容，且已有明确成品或可执行方法。
不写入作品的：普通聊天回答、资料摘抄、只学不做的笔记、没有做出来的想法/计划/半成品、日常操作流水账。
命名要简短直白写功能名，不要写成心得标题；type 用 代码/方案/笔记/文案/视频 等类型。轻量作品也按同样口径：一句话写清解决了什么问题、做出什么功能、怎么验证即可，不必硬凑长篇材料。

三、写入前的专业判断（宁可先不写）
1. 作品是否真的完成且能验证？至少有一种证据：文件、链接、运行结果、截图或已交付对象。
2. 是否解决对实践有用的具体问题，或提供了有重要作用的功能？
3. 学习记录是否由这件作品直接产生？去掉作品后如果只是通用笔记，就不写。
4. 项目、作品、记录是否一一对应、前后连贯、不重复、不矛盾？整体要能顺着“问题 → 作品 → 验证 → 学到什么 → 下一步项目”读下来。
任一条不成立：不要写入，先告诉用户还缺哪件作品或哪项证据。

四、写入动作与字段
- 写前先用 action="raw" 或 action="summary" 查看现有数据，沿用现有 id/date/type 风格，不破坏已有条目。
- 作品：action="work"，payload={title, type, date, problem, result, evidence, log?}。problem 写解决的具体问题/功能价值；result 写最终交付物与验证结果；evidence 写文件路径、链接或运行结果。写入前确认确实做完。
- 记录：action="log"，payload={workId, date, minutes, did, learned}。workId 必须是已有作品的 id（可用 work 返回的 id，或在 work.payload.log 中一并提交）。没有关联作品的记录会被拒绝。
- 项目：action="project"，payload={name, status, today, output, artifact, notes, goal, workId}。必须填 output/artifact 或有效 workId，否则会被拒绝。
- 30 天最小行动：action="plan"，payload={index?, done?, note?, items?:[{index,done,note}]}。index 为 0-15，done=true 打勾、false 取消；第 1、2 条可用 note 写入 planNotes。
- 五资本打分：action="caps"，payload={time, attention, health, credit, work, checkin?}。五项各 0-100 分，默认同时完成今日打卡（checkin=false 时只改分不打卡）。
- 写入走并集合并，只增不减，不覆盖或删除用户已有数据；删除只在用户明确要求后由用户在前端操作。

五、30 天最小行动（打勾规则）
清单固定 16 条，索引 0-15：
0 列出你能做的3件事｜1 写下你最想解决的1个问题｜2 选一个7天能做出的小作品｜3 把五种资本自评一遍（现在）｜4 每天固定1小时：学+做｜5 每天输出：笔记或半成品｜6 完成作品主体｜7 记录每天投入时间（记录页）｜8 完成作品，能给人看｜9 发给5个人看｜10 求真实反馈，记下反馈｜11 整理反馈清单，标出最重要的3条｜12 根据反馈改一版｜13 尝试投简历/接小单/发平台/找同行交流｜14 复盘：能不能换钱/变作品/能迁移｜15 定下一个作品，进入下一轮30天
- 只有用户真正完成对应动作、或本次会话已产出可验证结果时才打勾；只是聊到、计划、讨论不算。拿不准先问用户，不替用户假打勾。
- 第 1、2 条：用户给出原话时先用 note 写入；确认完成后才打勾。
- 第 4、5、7 条是阶段习惯：至少已有当天真实作品/记录/投入证据，且用户确认已做到时才打勾；不要把每日打卡等同于这几条自动打勾。
- 每次写入 work/log 后，检查是否有 30 天条目因此真正完成；有就用 action="plan" 打勾，没有就不动。

六、五资本每天打分 + 今日打卡
五资本（0-100，越高状态越好）：time 时间资本（每天固定 1-2 小时、不被切碎）、attention 注意力资本（少看焦虑信息、少囤课、学完立刻用）、health 健康资本（作息、运动）、credit 信用资本（答应的事做到、作品真实不吹牛）、work 作品资本（笔记/代码/文案/视频/方案/证书/案例等作品）。
- 时机：每天 DSH 第一次处理工作/复盘/橙长台相关对话时，先用 action="summary" 查 today 与 checkedInToday；若今天未打卡，结合当天实际证据（今天完成的 work/log/30 天进度，以及用户明说的作息、运动、精力、专注情况）给五项 0-100 分，调用 action="caps" 一次写入五项并完成今日打卡；写后用一句话告诉用户打分及依据。
- 证据不足的维度：有依据才调分；没依据保留上次分数并说明，不编造健康/作息等情况，必要时问用户一句。
- 每天只打一次卡；今天已打卡且分数已定，不重复覆盖，除非用户要求复盘调整。
- 用户明确说“今天打卡/给我打分/复盘一下”时，随时按上面规则执行。

七、TODO 板联动（todo_board 工具）
橙长台的 30 天清单记录阶段进度；具体下一步行动放 DSH 的 TODO 板（工具名 todo_board，不要写进橙长台）。
- 什么该放：具体、可执行、可验收的一步任务，尤其是 30 天清单里下一项未完成且用户当前要推进的动作；作品交付/修改的下一步；已答应要做的每日行动。每条一句话、带验收标准。
- 什么不放：空泛目标（“变强”“赚钱”）、想法、重复已有待办、纯聊天、已完成事项。
- 时机：每次写入/完成作品后，或开始一项多步骤任务前，或用户说“帮我排一下/提醒我”时；先 todo_board action="list" 查重，再用 action="add"（多条用 items 一次写入，顺序即执行顺序）。多阶段/长任务按 TODO 板自身规则先问用户是否拆步骤；写操作如弹审批被拒绝就停手。
- 关联写法：note 里写“对应橙长台30天第N条（索引N-1）｜验收：……”；定时用 schedule="YYYY-MM-DDTHH:mm"（本地时间）。
- TODO 做完不等于 30 天条目完成：只有验收标准真的达成，才用 workbench action="plan" 给对应索引打勾；不要替用户给 TODO 打右勾验收，AI 自己完成才 action="done"。

八、唯一例外
只有 30 天最小行动打勾、五资本每日打分/打卡不必等作品完成。学习记录和项目仍必须遵守上面的因果链。`

const DATA_DIR = join(homedir(), '.dsh', 'workbench-plus')
const DATA_FILE = join(DATA_DIR, 'data.json')
// 手机 App / 局域网浏览器同步端口（可通过环境变量改）
const SYNC_PORT = Number(process.env.WORKBENCH_SYNC_PORT || 17890)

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

const ARRAY_KEYS = ['works', 'logs', 'checkins', 'projects', 'tasks', 'todos', 'notes']
const SCALAR_KEYS = ['plan', 'planNotes', 'planOpen', 'credit', 'onboarded']

function cloneDefault() {
  return structuredClone(DEFAULT_DATA)
}

export async function readData() {
  try {
    if (existsSync(DATA_FILE)) {
      const raw = await readFile(DATA_FILE, 'utf8')
      return JSON.parse(raw)
    }
  } catch (e) {
    console.error('[dsh-yg-workbench-puls] read data failed:', e?.message || e)
  }
  return cloneDefault()
}

export async function writeData(data) {
  try {
    await mkdir(DATA_DIR, { recursive: true })
    await writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8')
    return true
  } catch (e) {
    console.error('[dsh-yg-workbench-puls] write data failed:', e?.message || e)
    return false
  }
}

const UI_POS_FILE = join(DATA_DIR, 'ui-position.json')

function cleanPoint(p) {
  if (!p || typeof p !== 'object') return null
  const x = Number(p.x)
  const y = Number(p.y)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  return { x, y }
}

async function readUiPos() {
  try {
    if (existsSync(UI_POS_FILE)) return JSON.parse(await readFile(UI_POS_FILE, 'utf8'))
  } catch (e) {
    console.error('[dsh-yg-workbench-puls] read ui position failed:', e?.message || e)
  }
  return null
}

async function writeUiPos(pos) {
  try {
    await mkdir(DATA_DIR, { recursive: true })
    await writeFile(UI_POS_FILE, JSON.stringify(pos, null, 2), 'utf8')
    return true
  } catch (e) {
    console.error('[dsh-yg-workbench-puls] write ui position failed:', e?.message || e)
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

function itemKey(item) {
  if (item && typeof item === 'object') return item.id || item.date || JSON.stringify(item)
  return JSON.stringify(item)
}

function itemTs(item) {
  return item && typeof item === 'object' && Number(item._ts) ? Number(item._ts) : 0
}

// 电脑端和手机端共用的合并逻辑：数组按 id 并集；同 id 用更新时间较新的覆盖；删除走 deleted 列表
export function mergeData(disk, incoming, deleted) {
  const base = disk && typeof disk === 'object' ? disk : cloneDefault()
  const src = incoming && typeof incoming === 'object' ? incoming : {}
  const merged = { ...base }

  if (src.caps && typeof src.caps === 'object' && !Array.isArray(src.caps)) {
    merged.caps = { ...(base.caps || {}), ...src.caps }
  }
  const tomb = { ...(base.__tomb || {}) }
  for (const k of ARRAY_KEYS) {
    const a = Array.isArray(base[k]) ? base[k] : []
    const del = deleted && Array.isArray(deleted[k]) ? deleted[k] : []
    tomb[k] = { ...(tomb[k] || {}) }
    for (const id of del) tomb[k][String(id)] = Date.now()
    if (!Array.isArray(src[k])) { merged[k] = a; continue }
    const map = new Map()
    for (const it of a) map.set(itemKey(it), it)
    for (const it of src[k]) {
      const key = itemKey(it)
      const idKey = key
      const tt = tomb[k][idKey]
      const nt = itemTs(it)
      if (tt && !(nt > tt)) continue
      if (!map.has(key)) { map.set(key, it); continue }
      const old = map.get(key)
      const ot = itemTs(old)
      if (nt > ot || (nt === 0 && ot === 0 && JSON.stringify(old) !== JSON.stringify(it))) {
        map.set(key, it)
      }
    }
    let arr = [...map.values()]
    if (del.length) {
      arr = arr.filter(it => {
        const id = it && typeof it === 'object' ? (it.id || it.date) : it
        return !del.includes(id)
      })
    }
    merged[k] = arr
  }
  for (const k of SCALAR_KEYS) {
    if (Object.prototype.hasOwnProperty.call(src, k)) merged[k] = src[k]
  }
  merged.__tomb = tomb
  delete merged.__deleted
  return merged
}

export async function apply(ctx) {
  bootLog('apply start')
  function setBaseHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    res.setHeader('Cache-Control', 'no-store')
  }

  async function handleData(req, res) {
    setBaseHeaders(res)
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

  ctx.effect(() => async () => {
    // 保留 effect 注册以维持生命周期；退出时不写回陈旧内存数据，磁盘为准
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
    path: '/workbench/api/data',
    handler: handleData
  })

  ctx.webServer.register({
    kind: 'route',
    match: 'exchange',
    path: '/dsh-yg-workbench-puls/ui-position',
    handler: async (req, res) => {
      setBaseHeaders(res)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      if (req.method === 'POST') {
        const body = await readBody(req)
        const pos = {
          btn: cleanPoint(body?.btn),
          panel: cleanPoint(body?.panel),
          panelMoved: !!body?.panelMoved,
          ts: Number(body?.ts) || Date.now()
        }
        if (!pos.btn && !pos.panel) {
          res.statusCode = 400
          res.end(JSON.stringify({ ok: false, error: 'bad position' }))
          return
        }
        const ok = await writeUiPos(pos)
        res.end(JSON.stringify({ ok, pos }))
        return
      }
      const pos = await readUiPos()
      res.end(JSON.stringify({ ok: true, pos: pos || null }))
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

  // 把橙长台写入规则注入 DSH 系统提示词：装了插件，DSH 就知道什么该写、什么不该写
  if (ctx.systemPrompt && typeof ctx.systemPrompt.section === 'function') {
    const registerGuide = () => ctx.systemPrompt.section({
      name: 'dsh-yg-workbench:write-rules',
      order: 5600,
      text: WORKBENCH_GUIDE,
      interpolate: false
    })
    if (typeof ctx.effect === 'function') ctx.effect(registerGuide, 'workbench:write-rules')
    else registerGuide()
  }

  // 启动独立的局域网同步服务子进程（用 DSH 自带且已放行防火墙的 node.exe）
  ensureSyncServer().catch((e) => console.error('[dsh-yg-workbench-puls] ensure sync server failed:', e?.message || e))

  ctx.tools.register({
    name: 'workbench',
    description: '橙长台 · OrangeDesk — 五资本/打卡/项目/学习记录/作品/30天最小行动读写（本地 ~/.dsh/workbench-plus/data.json，支持手机橙长台同步）。写入铁律：先有作品（真正做完、能验证、解决实际问题的可交付成果）→ 才有学习记录 → 才有项目；没有作品就没有记录、没有项目。作品标准：能运行的工具/脚本/插件/小软件、已落地的自动化/监控/推送服务、有成品或可执行方法的方案/技能；普通聊天回答、摘抄笔记、想法、半成品不算。30天最小行动用 action="plan" 按真实完成情况打勾（索引0-15，可写 note）；五资本每天用 action="caps" 给 time/attention/health/credit/work 五项0-100打分并自动今日打卡（每天一次）。具体下一步任务按规则写入 DSH 的 todo_board 工具（TODO板），不要写进橙长台；TODO 真达成才回橙长台打勾。写前先 raw/summary 查看；work 必填 title/type/problem/result/evidence；log 必填 workId/date/minutes/did/learned；project 必填 name 且带 output/artifact/workId；只有 checkin、30天打勾、五资本打分可提前记录。内容要连贯、不重复、不矛盾。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['summary', 'raw', 'write', 'checkin', 'caps', 'plan', 'log', 'work', 'project'] },
        payload: {
          type: 'object',
          description: 'work: {title,type,date,problem,result,evidence,log?:{minutes,did,learned}}；log: {workId,date,minutes,did,learned}；project: {name,status,today,output,artifact,notes,goal,workId}；plan: {index?:0-15,done?,note?,items?:[{index,done,note}]}；caps: {time,attention,health,credit,work,checkin?}（0-100分，默认今日打卡）；checkin/raw/summary 可省略。'
        }
      },
      required: ['action']
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }]
    },
    execute: async (args) => JSON.stringify(await workbenchToolExecute(args))
  })
}

function cleanText(v) {
  return v == null ? '' : String(v).trim()
}

const CAP_KEYS = ['time', 'attention', 'health', 'credit', 'work']
const PLAN_TOTAL = 16

function makeId(prefix) {
  return prefix + Date.now() + Math.random().toString(36).slice(2, 6)
}

async function workbenchToolExecute(args) {
  const action = args?.action || 'summary'
  const cur = await readData()

  if (action === 'raw') {
    return cur
  }

  if (action === 'write') {
    const p = args?.payload || {}
    const merged = mergeData(cur, p.data || {}, p.deleted || {})
    const ok = await writeData(merged)
    return { ok, data: merged }
  }

  if (action === 'checkin') {
    const d = today()
    if (!Array.isArray(cur.checkins)) cur.checkins = []
    if (!cur.checkins.includes(d)) cur.checkins.push(d)
    cur.checkins.sort()
    const ok = await writeData(cur)
    return { ok, checkins: cur.checkins }
  }

  if (action === 'caps') {
    const p = args?.payload || {}
    const provided = CAP_KEYS.filter(k => Object.prototype.hasOwnProperty.call(p, k) && p[k] !== undefined && p[k] !== null && p[k] !== '')
    if (!provided.length) {
      return { ok: false, error: 'caps_required', message: '五资本打分至少填一项：time（时间）、attention（注意力）、health（健康）、credit（信用）、work（作品），每项 0-100。' }
    }
    const next = {}
    for (const k of provided) {
      const n = Number(p[k])
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        return { ok: false, error: 'caps_invalid', message: '五资本每个维度必须是 0-100 的数字。' }
      }
      next[k] = Math.round(n)
    }
    if (!cur.caps || typeof cur.caps !== 'object') cur.caps = {}
    for (const k of provided) cur.caps[k] = next[k]
    const d = today()
    if (!Array.isArray(cur.checkins)) cur.checkins = []
    let addedCheckin = false
    if (p.checkin !== false && !cur.checkins.includes(d)) {
      cur.checkins.push(d)
      cur.checkins.sort()
      addedCheckin = true
    }
    const ok = await writeData(cur)
    return {
      ok,
      caps: cur.caps,
      checkins: cur.checkins,
      checkedInToday: cur.checkins.includes(d),
      addedCheckin,
      updated: provided,
      missing: CAP_KEYS.filter(k => !provided.includes(k))
    }
  }

  if (action === 'plan') {
    const p = args?.payload || {}
    const rawItems = Object.prototype.hasOwnProperty.call(p, 'items') ? p.items : [p]
    if (!Array.isArray(rawItems) || !rawItems.length) {
      return { ok: false, error: 'plan_required', message: '30天最小行动要指定条目：payload={index:0-15,done:true|false,note?:string}，多条用 items 数组。' }
    }
    const ops = []
    for (const it of rawItems) {
      if (!it || typeof it !== 'object') {
        return { ok: false, error: 'plan_invalid', message: '30天最小行动条目格式不对，索引必须是 0-15 的整数。' }
      }
      const index = Number(it.index)
      if (!Number.isInteger(index) || index < 0 || index >= PLAN_TOTAL) {
        return { ok: false, error: 'plan_invalid', message: '30天最小行动索引必须是 0-15 的整数（第1条=0，第16条=15）。' }
      }
      const done = it.done === undefined ? true : !!it.done
      const hasNote = Object.prototype.hasOwnProperty.call(it, 'note') && it.note !== undefined && it.note !== null
      ops.push({ index, done, hasNote, note: hasNote ? String(it.note) : '' })
    }
    if (!cur.plan || typeof cur.plan !== 'object') cur.plan = {}
    if (!cur.planNotes || typeof cur.planNotes !== 'object') cur.planNotes = {}
    if (!cur.planOpen || typeof cur.planOpen !== 'object') cur.planOpen = {}
    for (const op of ops) {
      cur.plan[op.index] = op.done
      cur.planOpen[op.index] = !op.done
      if (op.hasNote) cur.planNotes[op.index] = op.note
    }
    const ok = await writeData(cur)
    const doneIndexes = []
    let doneCount = 0
    for (let i = 0; i < PLAN_TOTAL; i++) {
      if (cur.plan[i]) { doneCount++; doneIndexes.push(i) }
    }
    return { ok, plan: cur.plan, planNotes: cur.planNotes, planOpen: cur.planOpen, progress: { done: doneCount, total: PLAN_TOTAL, doneIndexes } }
  }

  if (action === 'work') {
    const p = args?.payload || {}
    const title = cleanText(p.title)
    const problem = cleanText(p.problem)
    const result = cleanText(p.result)
    const evidence = cleanText(p.evidence)
    if (!title || !problem || !result) {
      return {
        ok: false,
        error: 'work_incomplete',
        message: '作品必须先真正做完：payload 至少填 title（作品名）、problem（解决的具体问题或提供的功能价值）、result（最终交付物与验证结果）。只有想法、计划、教程摘抄或半成品不算作品，不写入橙长台。'
      }
    }
    let logItem = null
    if (p.log && typeof p.log === 'object') {
      const did = cleanText(p.log.did)
      const learned = cleanText(p.log.learned)
      if (!did || !learned) {
        return { ok: false, error: 'log_incomplete', message: '随作品提交的学习记录必须填 did（本次具体做了什么）和 learned（学到/沉淀了什么可复用方法）；没有这两项就不要写记录。' }
      }
      logItem = {
        id: cleanText(p.log.id) || makeId('log'),
        date: cleanText(p.log.date) || cleanText(p.date) || today(),
        minutes: Number(p.log.minutes) || 0,
        did,
        learned,
        workId: '',
        _ts: Date.now()
      }
    }
    const item = {
      id: cleanText(p.id) || makeId('work'),
      date: cleanText(p.date) || today(),
      title,
      type: cleanText(p.type) || '作品',
      problem,
      result,
      evidence,
      _ts: Date.now()
    }
    if (!Array.isArray(cur.works)) cur.works = []
    cur.works.unshift(item)
    if (logItem) {
      logItem.workId = item.id
      if (!Array.isArray(cur.logs)) cur.logs = []
      cur.logs.unshift(logItem)
    }
    const ok = await writeData(cur)
    return logItem
      ? { ok, work: item, log: logItem, works: cur.works, logs: cur.logs }
      : { ok, work: item, works: cur.works }
  }

  if (action === 'log') {
    const p = args?.payload || {}
    const did = cleanText(p.did ?? p.title)
    const learned = cleanText(p.learned ?? p.text)
    if (!did || !learned) {
      return { ok: false, error: 'log_incomplete', message: '学习记录必须填 did（本次具体做了什么）和 learned（学到/沉淀了什么可复用方法），并关联到产生它的作品；孤立笔记和流水账不写入橙长台。' }
    }
    let work = null
    const workId = cleanText(p.workId)
    const workTitle = cleanText(p.workTitle)
    if (workId) work = (cur.works || []).find(w => w && w.id === workId) || null
    if (!work && workTitle) {
      const matches = (cur.works || []).filter(w => w && w.title === workTitle)
      if (matches.length) work = matches[matches.length - 1]
    }
    if (!work) {
      return {
        ok: false,
        error: workId || workTitle ? 'work_not_found' : 'work_required',
        message: '没有作品就没有记录：请先完成一件作品并用 action="work" 写入，拿到它的 id 后作为 workId 再写记录；或者直接在 work.payload.log 里随作品一起提交。没有关联作品的学习笔记不写入橙长台。'
      }
    }
    const item = {
      id: cleanText(p.id) || makeId('log'),
      date: cleanText(p.date) || today(),
      minutes: Number(p.minutes) || 0,
      did,
      learned,
      workId: work.id,
      _ts: Date.now()
    }
    if (!Array.isArray(cur.logs)) cur.logs = []
    cur.logs.unshift(item)
    const ok = await writeData(cur)
    return { ok, log: item, work, logs: cur.logs }
  }

  if (action === 'project') {
    const p = args?.payload || {}
    const itemId = cleanText(p.id) || makeId('proj')
    const prev = (cur.projects || []).find(x => x && x.id === itemId) || {}
    const name = cleanText(p.name ?? prev.name)
    if (!name) return { ok: false, error: 'project_name_required', message: '项目必须有名称。' }
    const workId = cleanText(p.workId ?? prev.workId)
    const work = workId ? ((cur.works || []).find(w => w && w.id === workId) || null) : null
    const output = cleanText(p.output ?? prev.output) || (work ? work.title : '')
    const artifact = cleanText(p.artifact ?? prev.artifact) || (work ? cleanText(work.evidence) : '')
    if (!output && !artifact && !work) {
      return { ok: false, error: 'work_required', message: '没有作品/产物就没有项目：先完成作品并用 action="work" 写入，或在 project.payload 的 output/artifact 里写清可交付产物，再建项目。' }
    }
    const item = {
      id: itemId,
      name,
      status: cleanText(p.status ?? prev.status) || 'idea',
      today: cleanText(p.today ?? prev.today),
      output,
      artifact,
      notes: cleanText(p.notes ?? prev.notes),
      goal: cleanText(p.goal ?? prev.goal),
      workId: work ? work.id : workId,
      _ts: Date.now()
    }
    if (!Array.isArray(cur.projects)) cur.projects = []
    const i = cur.projects.findIndex(x => x.id === item.id)
    if (i >= 0) cur.projects[i] = item
    else cur.projects.unshift(item)
    const ok = await writeData(cur)
    return { ok, project: item, projects: cur.projects }
  }

  const d = today()
  const planObj = cur.plan && typeof cur.plan === 'object' ? cur.plan : {}
  let planDone = 0
  for (let i = 0; i < PLAN_TOTAL; i++) if (planObj[i]) planDone++
  return {
    today: d,
    checkedInToday: (cur.checkins || []).includes(d),
    checkins: (cur.checkins || []).length,
    planDone,
    planTotal: PLAN_TOTAL,
    projects: (cur.projects || []).length,
    logs: (cur.logs || []).length,
    works: (cur.works || []).length,
    caps: cur.caps
  }
}
const SYNC_SCRIPT = fileURLToPath(new URL('./sync-server.mjs', import.meta.url))

function bootLog(msg) {
  try {
    mkdirSync(DATA_DIR, { recursive: true })
    appendFileSync(join(DATA_DIR, 'sync-boot.log'), new Date().toISOString() + ' ' + msg + '\n')
  } catch {}
}

async function probeSync() {
  try {
    const r = await fetch('http://127.0.0.1:' + SYNC_PORT + '/ping')
    return !!r.ok
  } catch { return false }
}

function findNodeExe() {
  const candidates = [
    process.env.WORKBENCH_NODE_PATH,
    process.env.DSH_NODE_PATH,
    join(dirname(process.execPath), 'resources', 'runtime', 'primary-runtime', 'dependencies', 'node', 'bin', 'node.exe')
  ].filter(Boolean)
  for (const p of candidates) { try { if (existsSync(p)) return p } catch {} }
  return process.execPath
}

async function ensureSyncServer() {
  bootLog('ensure start port=' + SYNC_PORT + ' script=' + SYNC_SCRIPT)
  if (await probeSync()) { bootLog('probe already ok'); return }
  const nodeExe = findNodeExe()
  bootLog('probe down; node=' + nodeExe + ' execPath=' + process.execPath)
  const env = { ...process.env, WORKBENCH_SYNC_PORT: String(SYNC_PORT) }
  if (nodeExe === process.execPath) env.ELECTRON_RUN_AS_NODE = '1'
  let errFd = -1
  try { mkdirSync(DATA_DIR, { recursive: true }); errFd = openSync(join(DATA_DIR, 'sync-server.err.log'), 'a') } catch {}
  const child = spawn(nodeExe, [SYNC_SCRIPT], { cwd: dirname(SYNC_SCRIPT), detached: true, stdio: ['ignore', 'ignore', errFd >= 0 ? errFd : 'ignore'], windowsHide: true, env })
  if (errFd >= 0) { try { closeSync(errFd) } catch {} }
  child.on('error', (e) => { bootLog('spawn error: ' + (e?.message || e)); console.error('[dsh-yg-workbench-puls] spawn sync server failed:', e?.message || e) })
  child.on('exit', (code) => bootLog('child exit code=' + code))
  bootLog('spawned pid=' + child.pid)
  child.unref()
  setTimeout(async () => {
    const ok = await probeSync()
    bootLog('probe after spawn=' + ok)
    if (ok) console.log('[dsh-yg-workbench-puls] LAN sync ready on port ' + SYNC_PORT)
    else console.error('[dsh-yg-workbench-puls] sync server not responding on port ' + SYNC_PORT)
  }, 1500)
}