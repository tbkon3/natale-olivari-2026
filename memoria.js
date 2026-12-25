'use strict'
const { quiz, themes, words, numbers, icons, sayings, films, before, votes } = require('./contenuti')
const { portraits, categories } = require('./riconoscimento')
const facts = require('./curiosita')

const defaults = { mode: 'fresh', last: 3, confirm: false }
const normal = (s) => String(s).trim().toLocaleLowerCase('it').normalize('NFC')
const key = (kind, value) => kind + ':' + normal(value)

// La stessa domanda può comparire come quiz, vero/falso, finale o a difficoltà diversa.
function cardKey(c) {
  if (!c) return
  const b = c.original || c
  switch (c.k) {
    case 'quiz': case 'tf': case 'final': case 'vintage':
      return key('quiz', b.q.split(' → ')[0])
    case 'number': case 'vote': return key(c.k, b.q)
    case 'photo': case 'song': return key(c.k, c.file)
    case 'mystery': return key('image', c.file || c.pic)
    case 'film': return key('film', c.pic)
    case 'before': return key('before', [...c.options].sort().join('|'))
    case 'proverb': case 'wheel': return key('saying', c.a)
    case 'draw': case 'mime': case 'taboo': return key('word', c.a)
    // La griglia di memoria è generata al momento, senza un archivio finito.
  }
}

function catalogue(custom, media) {
  const pools = {}
  function add(kind, group, id, value, priority = false) {
    ;(pools[kind] ??= []).push({ group, id: key(kind, id), value, priority })
  }
  for (const [topic, rows] of Object.entries(quiz)) {
    for (const line of rows) {
      const row = line.split('|')
      add('quiz', topic, row[0], { topic, row })
    }
  }
  for (const c of custom) add('quiz', c.topic, c.row[0], { ...c, custom: true }, true)
  for (const [pic, a] of icons) add('image', 'icons', pic, { q: 'Che cos’è?', pic, a })
  for (const { file, group, a } of portraits)
    add('image', group, file, { file, a, topic: categories[group], q: group === 'animals' ? 'Che animale è?' : 'Chi è nella foto?' })
  for (const m of media) add(m.kind, m.kind === 'photo' ? normal(m.a) : '', m.id, m)
  for (const topic of themes) for (const line of words[topic].split('|'))
    add('word', topic, line.split(',')[0], line)
  for (const line of numbers) {
    const [topic, q] = line.split('|')
    add('number', topic, q, line)
  }
  for (const line of films) add('film', '', line.split('|')[0], line)
  for (const line of before) add('before', '', line.split('|').sort().join('|'), line)
  for (const line of votes) add('vote', '', line, line)
  for (const line of sayings) add('saying', '', line, line)
  return pools
}

// Prima gli inediti, poi quelli che mancano da più tempo. A parità di precedenza
// alterna persone, argomenti o categorie. La priorità dei file personali vale a parità di memoria.
function picker(custom, media, ranks, shuffle) {
  const pools = catalogue(custom, media)
  const bags = new Map(), draws = new Map()
  let turn = 0
  return function take(kind, groups, name = kind) {
    if (!bags.has(name)) {
      const rows = pools[kind]?.filter((x) => !groups || groups.includes(x.group)) || []
      if (!rows.length) throw Error('Per questa manche carica prima almeno un file')
      const byGroup = new Map()
      for (const row of shuffle(rows)) {
        const group = kind === 'number' ? '' : row.group
        if (!byGroup.has(group)) byGroup.set(group, [])
        byGroup.get(group).push(row)
      }
      const ordered = []
      const queues = shuffle([...byGroup.values()])
      for (const queue of queues) queue.sort((a, b) =>
        (ranks.get(b.id) || 0) - (ranks.get(a.id) || 0) || Number(a.priority) - Number(b.priority))
      while (ordered.length < rows.length) {
        for (const queue of kind === 'photo' ? queues : shuffle(queues))
          if (queue.length) ordered.push(queue.pop())
      }
      bags.set(name, ordered)
    }
    const bag = bags.get(name)
    // Le domande Nostalgia sono condivise con il quiz generale.
    const rank = (x) => draws.get(x.id) || ranks.get(x.id) || 0
    let best = 0
    for (let i = 1; i < bag.length; i++) if (rank(bag[i]) < rank(bag[best])) best = i
    const [row] = bag.splice(best, 1)
    draws.set(row.id, 1e12 + ++turn)
    bag.push(row)
    return row
  }
}

function openMemory(db, game) {
  db.exec(`CREATE TABLE IF NOT EXISTS recall_settings (id INTEGER PRIMARY KEY, prefs TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS recall_games (seq INTEGER PRIMARY KEY, game TEXT UNIQUE, items TEXT NOT NULL);`)
  const read = db.prepare('SELECT prefs FROM recall_settings WHERE id=1').get()
  let prefs = read ? JSON.parse(read.prefs) : { ...defaults }
  const storePrefs = db.prepare('INSERT OR REPLACE INTO recall_settings VALUES (1,?)')
  const record = db.prepare('INSERT INTO recall_games(game,items) VALUES (?,?) ON CONFLICT(game) DO UPDATE SET items=excluded.items')
  const games = new Map(db.prepare('SELECT game,items FROM recall_games ORDER BY seq').all()
    .map((x) => [x.game, new Set(JSON.parse(x.items))]))
  let cache
  function append(id, keys) {
    const entries = games.get(id) || new Set()
    const additions = keys.filter((k) => k && !entries.has(k))
    if (!additions.length) return
    const updated = new Set([...entries, ...additions])
    record.run(id, JSON.stringify([...updated]))
    games.set(id, updated)
    cache = null
  }
  function observe(g) {
    if (['prepare', 'watch', 'live', 'result'].includes(g.phase)) append(g.id, [cardKey(g.card)])
  }
  if (!read) {
    // Solo l'ultimo stato contiene le carte. Non dedurre turni giocati dalla sola scaletta.
    const played = game.log.filter((e) => !['manual', 'undo'].includes(e.stat))
    append(game.id, played.map((e) => cardKey(game.deck[e.i])))
    observe(game)
    storePrefs.run(JSON.stringify(prefs))
  }
  function ranks(mode = prefs.mode) {
    const map = new Map()
    if (mode === 'free') return map
    let i = 0
    for (const items of games.values()) {
      i++
      if (mode === 'recent' && i <= games.size - prefs.last) continue
      for (const item of items) map.set(item, i)
    }
    return map
  }
  function stats(custom, media) {
    if (cache) return cache
    const pools = catalogue(custom, media)
    const all = ranks('fresh'), blocked = ranks()
    function count(rows = []) {
      const ids = [...new Set(rows.map((x) => x.id))]
      return { total: ids.length, fresh: ids.filter((id) => !all.has(id)).length,
        ready: ids.filter((id) => !blocked.has(id)).length }
    }
    const general = pools.quiz.filter((x) => themes.includes(x.group))
    const special = pools.quiz.filter((x) => facts.topics.includes(x.group))
    const summary = [
      ['Foto di famiglia', count(pools.photo)], ['Quiz e domande personali', count(general)],
      ['Curiosità e miti', count(special)], ['Immagini da indovinare', count(pools.image)],
      ['Stime', count(pools.number)], ['Disegno, mimo e tabù', count(pools.word)],
      ['Film', count(pools.film)], ['Proverbi e ruota', count(pools.saying)],
      ['Sondaggi', count(pools.vote)], ['Prima o dopo', count(pools.before)],
    ]
    if (pools.song) summary.push(['Brani', count(pools.song)])
    const topics = [...themes, ...facts.topics].map((t) => [t, count(pools.quiz.filter((x) => x.group === t))])
    const pictures = Object.entries(categories).map(([k, t]) => [t, count(pools.image.filter((x) => x.group === k))])
    return cache = { ...prefs, games: games.size, summary, topics, pictures }
  }
  return {
    observe, stats, ranks,
    invalidate() { cache = null },
    set(d) {
      if (!d || !['fresh', 'recent', 'free'].includes(d.mode) || !Number.isInteger(d.last) ||
          d.last < 1 || d.last > 100 || typeof d.confirm !== 'boolean') throw Error('Controlla le opzioni della memoria')
      const next = { mode: d.mode, last: d.last, confirm: d.confirm }
      storePrefs.run(JSON.stringify(next))
      prefs = next
      cache = null
    },
    reset() {
      db.exec('DELETE FROM recall_games')
      games.clear()
      cache = null
    },
    duplicates(deck) {
      if (!prefs.confirm || prefs.mode === 'free') return 0
      const used = ranks()
      let n = 0
      for (const c of deck) {
        const id = cardKey(c)
        if (!id) continue
        if (used.has(id)) n++
        used.set(id, 1)
      }
      return n
    },
  }
}
module.exports = { openMemory, picker, cardKey }
