'use strict'
const { express, Server, qr } = require('./librerie.cjs')
const { DatabaseSync } = require('node:sqlite')
const { randomUUID } = require('node:crypto')
const Occhio = require('./public/occhio')
const { icons } = require('./contenuti')
const { byFile, categories, portraits } = require('./riconoscimento')
const facts = require('./curiosita')
const { openMemory } = require('./memoria')
const { applyLevel, settings: levelSettings } = require('./difficolta')
const {
  retry,
  canReact,
  ready,
  setDrawingTime,
  mix,
  base,
  build,
  advance,
  command,
  answer,
  modes,
  themes,
  presets,
  remaining,
  check,
  buzzer,
  toggle,
} = require('./motore')
const fs = require('node:fs'),
  path = require('node:path')
const port = Number(process.env.MUU_PORT || 3000)
const pin = '666666'
const net = Object.entries(require('node:os').networkInterfaces())
  .flatMap(([n, v]) => v.filter((x) => x.family === 'IPv4' && !x.internal).map((x) => ({ ip: x.address, n })))
  .sort(
    (a, b) => Number(/virtual|vpn|vethernet|wsl/i.test(a.n)) - Number(/virtual|vpn|vethernet|wsl/i.test(b.n)),
  )
const localUrl = 'http://127.0.0.1:' + port
const urls = [...new Set([...net.map((x) => 'http://' + x.ip + ':' + port), localUrl])]
let url = urls[0]
const dir = process.env.MUU_DATA || path.join(__dirname, 'dati')
fs.mkdirSync(dir, { recursive: true })
const dbPath = path.join(dir, 'muu.sqlite')
// Il primo avvio importa i ritratti. Un aggiornamento non deve sostituire le partite locali.
if (!fs.existsSync(dbPath)) {
  fs.copyFileSync(path.join(__dirname, 'contenuti', 'ritratti.sqlite'), dbPath, fs.constants.COPYFILE_EXCL)
}
const db = new DatabaseSync(dbPath)
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, game TEXT);
 CREATE TABLE IF NOT EXISTS history (id TEXT PRIMARY KEY, day TEXT, result TEXT, log TEXT);
 CREATE TABLE IF NOT EXISTS custom (id TEXT PRIMARY KEY, topic TEXT, row TEXT);
 CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, kind TEXT, a TEXT, bytes BLOB);`)
require('./ritratti')(db)
const saveStmt = db.prepare('INSERT OR REPLACE INTO state VALUES(1,?)')
let g = JSON.parse(db.prepare('SELECT game FROM state').get()?.game || 'null') || base()
g.rules ??= Occhio.defaults()
g.skin ??= 'natale'
g.mistakes ??= {}
if (g.phase === 'live' && Occhio.active(g) && g.blocked?.length) {
  for (const id of g.blocked) g.mistakes[id] = { count: 1, penalty: 0, waitUntil: 0 }
  g.blocked = []
}
g.drawSeconds ??= g.deck.find((card) => card.k === 'draw')?.seconds ?? 60
if (g.level == null) applyLevel(g, 15, false)
if (g.duration && !g.paused && !g.buzz) {
  g.left = Math.max(3000, Math.min(g.duration, g.until - (g.saved || Date.now())))
  g.paused = true
}
const custom = () =>
  db
    .prepare('SELECT * FROM custom')
    .all()
    .map((x) => ({ ...x, row: JSON.parse(x.row) }))
const media = () => db.prepare('SELECT id,kind,a FROM media').all()
const recall = openMemory(db, g)
const history = () =>
  db
    .prepare('SELECT id,day,result FROM history ORDER BY rowid DESC LIMIT 20')
    .all()
    .map((x) => ({ ...x, result: JSON.parse(x.result) }))
function save() {
  recall.observe(g)
  g.saved = Date.now()
  saveStmt.run(JSON.stringify(g))
  if (g.phase === 'end')
    db.prepare('INSERT OR REPLACE INTO history VALUES(?,?,?,?)').run(
      g.id,
      new Date().toLocaleDateString('it-IT'),
      JSON.stringify(rank()),
      JSON.stringify(g.log),
    )
}
const app = express(),
  http = require('node:http').createServer(app)
const io = new Server(http, {
  serveClient: false,
  maxHttpBufferSize: 8500000,
  allowRequest: (req, done) => {
    const host = req.headers.host,
      origin = req.headers.origin
    done(
      null,
      [...urls, 'http://localhost:' + port].includes('http://' + host) &&
        (!origin || origin === 'http://' + host),
    )
  },
})
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  res.set('X-Content-Type-Options', 'nosniff')
  res.set(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self' ws:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  )
  next()
})
app.get(['/', '/admin'], (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')))
app.get('/tv', (_, res) =>
  res.send(
    fs
      .readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8')
      .replace('</head>', '<noscript><meta http-equiv="refresh" content="1;url=/tv-base"></noscript></head>'),
  ),
)
const tvBase = require('./tv-base')
let cheering = { stamp: null, count: 0 }
app.get(['/tv-base', '/tv-base/state'], (req, res) => {
  const state = view({ data: {} }, rank())
  const frame = tvBase.frame(
    state,
    modes,
    g.lines || [],
    cheering.stamp === state.stamp ? cheering.count : 0,
    cheering.index,
  )
  if (req.path === '/tv-base/state') res.json(frame)
  else res.send(tvBase.page(frame))
})
app.get('/qr.png', async (_, res) =>
  res.type('png').send(await qr.toBuffer(url + '/', { width: 360, margin: 4 })),
)
app.get('/qr', async (req, res) =>
  res.type('svg').send(
    await qr.toString(url + (req.query.admin ? '/admin' : '/'), {
      type: 'svg',
      margin: 3,
      color: { dark: '#211244' },
    }),
  ),
)
app.get('/file/:id', (req, res) => {
  if (req.params.id !== g.card?.file || !['live', 'result'].includes(g.phase)) return res.sendStatus(404)
  if (byFile.has(req.params.id)) {
    res.set('Cache-Control', 'no-store')
    const portrait = byFile.get(req.params.id)
    return res.sendFile(path.join(__dirname, 'contenuti', 'riconoscimento', portrait.file + '.' + portrait.ext))
  }
  const file = db.prepare('SELECT kind,bytes FROM media WHERE id=?').get(req.params.id)
  if (!file) return res.sendStatus(404)
  res.type(file.kind === 'photo' ? 'image/jpeg' : 'audio/mpeg').send(Buffer.from(file.bytes))
})
app.use(express.static(path.join(__dirname, 'public')))
const sockets = () => [...io.sockets.sockets.values()]
const who = (s) => s.data.key && g.players.find((p) => p.key === s.data.key)
const online = () =>
  new Set(
    sockets()
      .map((s) => who(s)?.id)
      .filter(Boolean),
  )
function rank() {
  const connected = online()
  return g.players
    .map(({ key, ...p }) => ({ ...p, online: connected.has(p.id) }))
    .sort((a, b) => b.score - a.score)
}
function prizes() {
  let list = []
  for (let [label, stats] of [
    ['Cervellone', ['hit']],
    ['Dito più veloce', ['buzz']],
    ['Talento da palco', ['actor']],
    ['Re del pronostico', ['near', 'vote']],
  ]) {
    const tally = g.players
      .map((p) => ({
        name: p.name,
        n: g.log.filter((x) => x.id === p.id && !x.cancelled && stats.includes(x.stat)).length,
      }))
      .sort((a, b) => b.n - a.n)
    if (tally[0]?.n)
      list.push([
        label,
        tally
          .filter((x) => x.n === tally[0].n)
          .map((x) => x.name)
          .join(' · '),
      ])
  }
  return list
}
function view(s, players) {
  const p = who(s),
    admin = !!s.data.admin,
    c = g.card,
    phase = g.phase
  const visible = admin || phase === 'result',
    isActor = p && p.id === g.actor,
    hidden = !admin && c?.k === 'final' && !g.board
  let card
  if (c) {
    card = {
      k: c.k,
      gallery: c.gallery,
      j: c.j,
      total: c.total,
      round: c.round,
      topic: c.topic,
      buzzer: buzzer.includes(c.k),
    }
    if (visible || phase === 'live') {
      Object.assign(card, {
        q: c.q,
        options: c.options,
        file: c.file,
        pic: c.k === 'memory' && phase === 'live' ? undefined : c.pic,
      })
      if (c.k === 'wheel' && phase === 'live') {
        const shown = c.order.slice(0, Math.floor((1 - remaining(g) / g.duration) * c.order.length))
        card.phrase = c.a.toUpperCase().replace(/[A-ZÀ-Ü]/g, (l) => (shown.includes(l) ? l : '_'))
      }
    }
    if (phase === 'watch') card.pic = c.pic
    if (phase === 'result') {
      const item = facts.lookup(c)
      if (item) card.explanation = { text: item.why, signature: item.signature }
    }
    if (phase === 'result' && byFile.has(c.file)) {
      const { tag, fact } = byFile.get(c.file)
      Object.assign(card, { tag, fact })
    }
    if (visible || (isActor && ['prepare', 'live'].includes(phase))) {
      card.a = c.a
      card.ban = c.ban
    }
  }
  const x = {
    url,
    admin,
    phase,
    skin: g.skin,
    rules: g.rules,
    fog: !!Occhio.active(g),
    offer: g.offer,
    mistake: p && g.mistakes[p.id],
    reactAllowed: !!p && canReact(g, p.id),
    stamp: g.stamp,
    i: g.i,
    size: g.deck.length,
    rounds: Math.max(0, ...g.deck.map((c) => c.round)),
    mixed: g.mixed ?? false,
    card,
    players: hidden
      ? players.map((x) => ({ ...x, score: null })).sort((a, b) => a.name.localeCompare(b.name))
      : players,
    actor: g.actor,
    me: p?.id,
    buzz: g.buzz,
    blocked: p && g.blocked?.includes(p.id),
    paused: g.paused,
    board: g.board,
    auto: g.auto,
    quiet: g.quiet,
    drawSeconds: g.drawSeconds,
    left: remaining(g),
    duration: g.duration,
    submitted: Object.keys((phase === 'bet' ? g.bets : g.answers) || {}).length,
    bet: p && g.bets?.[p.id],
    answer: p && g.answers?.[p.id]?.v,
    outcome: phase === 'result' ? (hidden ? { a: g.outcome.a, rows: [] } : g.outcome) : undefined,
    awards: phase === 'end' ? prizes() : undefined,
  }
  if (admin) {
    const files = media(), questions = custom()
    Object.assign(x, {
      difficulty: levelSettings(g),
      queue: g.deck.slice(g.i + 1, g.i + 5).map((x) => x.k),
      hasDraw: g.deck.slice(Math.max(0, g.i)).some((x) => x.k === 'draw'),
      urls,
      log: g.log.slice(-10).reverse(),
      history: history(),
      media: files,
      custom: questions,
      recall: recall.stats(questions, files),
      next: g.deck[g.i + 1]?.k,
    })
  }
  return x
}
function send(s, players = rank()) {
  s.emit('state', view(s, players))
}
function broadcast() {
  const players = rank()
  for (const s of sockets()) send(s, players)
}
function commit() {
  save()
  broadcast()
}
function sendLines(s) {
  s.emit('lines', g.lines || [])
}
const attempts = new Map()
function login(s, code) {
  const ip = s.handshake.address,
    now = Date.now(),
    a = (attempts.get(ip) || []).filter((t) => t > now - 60000)
  check(a.length < 15, 'Troppi tentativi. Attendi un minuto.')
  if (code !== pin) {
    attempts.set(ip, [...a, now])
    check(false, 'PIN errato. Leggi la finestra di avvio sul PC.')
  }
  s.data.admin = true
}
const clean = (v, n) =>
  String(v ?? '')
    .replace(/[\x00-\x1f<>]/g, '')
    .trim()
    .slice(0, n)
function manage(s, op, d) {
  if (op === 'url') {
    check(urls.includes(d))
    if (url !== d) {
      url = d
      showGuide()
    }
    return
  }
  if (op === 'new') {
    const group = d === true ? g.players.map((p) => ({ ...p, score: 0 })) : []
    g = { ...base(), skin: g.skin, rules: g.rules }
    g.players = group
    return
  }
  if (op === 'recall' || op === 'clearRecall') {
    if (op === 'recall') recall.set(d)
    else {
      check(['lobby', 'end'].includes(g.phase) && d === true, 'Azzera la memoria tra due partite')
      recall.reset()
    }
    return
  }
  if (op === 'start') {
    check(g.phase === 'lobby' && g.players.length, 'Fai entrare almeno un giocatore')
    check([0.75, 1, 1.35, 1.7].includes(d.scale))
    const deck = build(d, custom(), media(), recall.ranks())
    const repeat = recall.duplicates(deck)
    if (repeat && d.allowRepeat !== true) {
      s.emit('repeatNeeded', repeat)
      return
    }
    g.deck = deck
    setDrawingTime(g, d.drawSeconds ?? Math.round(modes.draw[2] * d.scale))
    if (d.mixed) mix(g, true)
    applyLevel(g, d.level ?? 15, d.progressive ?? false)
    g.auto = !!d.auto
    g.scale = d.scale
    g.quiet = !!d.quiet
    advance(g, online())
    return
  }
  if (op === 'custom') {
    check(themes.includes(d.topic) && Array.isArray(d.row) && d.row.length === 5)
    let row = d.row.map((v, i) => clean(v, i ? 55 : 150))
    check(row.every(Boolean) && new Set(row.slice(1)).size === 4, 'Servono 4 risposte diverse')
    db.prepare('INSERT OR REPLACE INTO custom VALUES(?,?,?)').run(
      custom().find((x) => x.id === d.id)?.id || randomUUID(),
      d.topic,
      JSON.stringify(row),
    )
    return
  }
  if (op === 'media') {
    check(
      ['photo', 'song'].includes(d.kind) &&
        clean(d.a, 50) &&
        Buffer.isBuffer(d.bytes) &&
        d.bytes.length <= 8000000,
      'File non valido o troppo grande',
    )
    if (d.kind === 'photo') check(d.bytes[0] === 255 && d.bytes[1] === 216)
    else check(d.bytes.subarray(0, 3).toString() === 'ID3' || d.bytes[0] === 255, 'Scegli un file MP3')
    db.prepare('INSERT INTO media VALUES(?,?,?,?)').run(randomUUID(), d.kind, clean(d.a, 50), d.bytes)
    return
  }
  if (op === 'delete') {
    check(['end', 'lobby'].includes(g.phase), 'Puoi eliminare i file tra una partita e l’altra')
    db.prepare('DELETE FROM custom WHERE id=?').run(d)
    db.prepare('DELETE FROM media WHERE id=?').run(d)
    return
  }
  if (op === 'sound') {
    check(['moo', 'win'].includes(d))
    io.emit('sound', d)
    return
  }
  command(g, op, d, online(), op === 'change' ? recall.ranks() : undefined)
  if (op === 'change') io.emit('lines', [])
}
// Raggruppa i tocchi per 50 ms senza scartarli né salvare le reazioni su SQLite.
const reactions = new Map()
setInterval(() => {
  if (!reactions.size) return
  const rows = [...reactions.values()].filter((r) => r.stamp === g.stamp && r.game === g.id)
  reactions.clear()
  if (cheering.stamp !== g.stamp) cheering = { stamp: g.stamp, count: 0 }
  for (const row of rows) {
    cheering.count += row.count
    cheering.index = row.index
  }
  if (rows.length)
    io.to('tv').emit(
      'reactions',
      rows.map(({ id, index, count, stamp }) => ({ id, index, count, stamp })),
    )
}, 50)
io.on('connection', (s) => {
  const auth = s.handshake.auth || {}
  if (auth.tv === true) s.join('tv')
  if (typeof auth.key === 'string' && /^[a-f0-9]{32}$/.test(auth.key)) s.data.key = auth.key
  if (auth.pin)
    try {
      login(s, auth.pin)
    } catch {}
  const groups = Object.entries(categories).map(([id, label]) => ({
    id, label, count: id === 'icons' ? icons.length : portraits.filter((item) => item.group === id).length,
  }))
  const specials = facts.topics.map((topic) => ({ topic, count: facts.rows[topic].length }))
  s.emit('meta', { modes, themes, presets, illustrationCount: icons.length, groups, specials })
  if (who(s)) broadcast()
  else send(s)
  sendLines(s)
  s.on('disconnect', () => {
    if (who(s)) broadcast()
  })
  s.on('cmd', (packet, ack) => {
    try {
      const { op, d, stamp } = packet,
        p = who(s)
      check(typeof op === 'string')
      if (op === 'login') login(s, d)
      else if (op === 'join') {
        check(s.data.key && g.phase !== 'end')
        const name = clean(d.name, 18)
        check(
          name && !g.players.some((x) => x !== p && x.name.toLowerCase() === name.toLowerCase()),
          'Scegli un nome diverso, questo è già in gara',
        )
        check([d.face, d.color, d.hat].every((v, i) => Number.isInteger(v) && v >= 0 && v < [24, 6, 5][i]))
        const player = { name, face: d.face, color: d.color, hat: d.hat }
        if (p) Object.assign(p, player)
        else {
          check(g.players.length < 40, 'Sala piena')
          g.players.push({ ...player, id: randomUUID(), key: s.data.key, score: 0 })
        }
      } else if (op === 'react') {
        if (!p || stamp !== g.stamp || !canReact(g, p.id)) return
        if (!Number.isInteger(d) || d < 0 || d >= 6) return
        const key = p.id + ':' + d
        const old = reactions.get(key)
        if (old && old.stamp === stamp && old.game === g.id) old.count++
        else reactions.set(key, { id: p.id, index: d, count: 1, stamp, game: g.id })
        return
      } else {
        check(stamp === g.stamp, 'Schermata aggiornata, riprova')
        if (op === 'retry') {
          check(p)
          retry(g, p.id, d)
        } else if (op === 'ready') {
          check(p)
          ready(g, p.id)
        } else if (op === 'answer') {
          check(p)
          answer(g, p.id, d)
        } else {
          check(s.data.admin, 'Accesso riservato alla regia')
          manage(s, op, d)
          if (['custom', 'media', 'delete'].includes(op)) recall.invalidate()
        }
      }
      commit()
      if (typeof ack === 'function') ack(true)
    } catch (e) {
      if (typeof ack === 'function') ack(false)
      s.emit('notice', e.message.length < 110 ? e.message : 'Controlla i dati inseriti')
    }
  })
  s.on('ink', (line) => {
    if (
      g.card?.k !== 'draw' ||
      g.phase !== 'live' ||
      g.paused ||
      g.buzz ||
      !remaining(g) ||
      who(s)?.id !== g.actor
    )
      return
    if (line === 'clear' || line === 'undo') {
      if (line === 'clear') g.lines = []
      else {
        let id = g.lines.at(-1)?.[6]
        while (g.lines.length && g.lines.at(-1)[6] === id) g.lines.pop()
      }
      io.emit('lines', g.lines)
      save()
      return
    }
    if (
      !Array.isArray(line) ||
      line.length !== 7 ||
      line.some((v) => !Number.isInteger(v) || v < 0 || v > 1000000) ||
      line[4] > 7 ||
      line[5] > 36 ||
      g.lines.length >= 20000
    )
      return
    g.lines.push(line)
    s.broadcast.emit('line', line)
  })
})
let lastWheel = -1
setInterval(() => {
  if (!g.duration || g.paused || g.buzz || g.board) return
  if (g.card?.k === 'wheel' && g.phase === 'live') {
    const n = Math.floor(remaining(g) / 500)
    if (lastWheel !== n) {
      lastWheel = n
      broadcast()
    }
  }
  if (remaining(g) <= 0 && (g.auto || !['intro', 'result'].includes(g.phase))) {
    command(g, 'go', null, online())
    commit()
  }
}, 120)
setInterval(() => {
  if (g.card?.k === 'draw' && g.phase === 'live' && g.lines.length) save()
}, 2500)
const localAdmin = localUrl + '/admin'

function showGuide() {
  const localOnly = url === localUrl
  const remoteAdmin = localOnly
    ? '   Nessun indirizzo di rete selezionato per TV e telefoni.'
    : `   Sul telefono: ${url}/admin
   In alternativa, usa il QR sul PC in regia sotto "TV e rete di casa".`
  const tv = localOnly
    ? '   Con il cavo HDMI scegli "Apri la TV" in regia. Mostra solo quella scheda.'
    : `   Browser TV: ${url}/tv    Premi "Attiva audio".
   TV bloccata? Apri ${url}/tv-base (senza audio).
   Con il cavo HDMI, dal PC scegli "Apri la TV" e mostra solo quella scheda.`
  const phones = localOnly
    ? (net.length
        ? '   In regia, sotto "TV e rete di casa", scegli un indirizzo della rete.'
        : '   Collega il PC alla rete di casa, poi riavvia il gioco per i telefoni.')
    : `   Inquadra il QR sulla TV o apri ${url}/
   Scegli nome e avatar, poi premi "Eccomi!". Per giocare non serve il PIN.`

  console.log(`
  1. CONDUTTORE - PC o telefono personale                 PIN regia: ${pin}
   Sul PC:       ${localAdmin}
${remoteAdmin}

  2. TV - Mostra il gioco. Tieni nascosti il PIN e le soluzioni.
${tv}

  3. GIOCATORI - Un telefono per persona o squadra
${phones}
   Quiz: tocca la risposta. A voce: premi "LO SO!" e aspetta il tuo nome.
   Se tocca a te disegnare, premi "Sono pronto, disegno!" sul telefono.

  4. VIA! - Sul dispositivo che usi per la regia
   Scegli la scaletta, controlla i nomi in sala e premi "Inizia lo show".
   Per le risposte a voce premi "Giusto!" o "Sbagliato".
   In manuale usa "Via!" e "Avanti". A fine serata premi Ctrl+C qui sul PC.`)
}

http.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE'
    ? `Porta ${port} occupata. Se il gioco e' gia aperto, usa la prima finestra.
Regia sul PC: ${localAdmin}`
    : e.message)
  process.exit(1)
})
http.listen(port, '0.0.0.0', () => {
  const open = process.argv.includes('--open')
  if (!open) console.log('  OLIVARI SHOW!    Guida rapida - Lascia aperta questa finestra.')
  showGuide()
  if (open)
    require('node:child_process').execFile('rundll32.exe', ['url.dll,FileProtocolHandler', localAdmin])
})
