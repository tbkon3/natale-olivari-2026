'use strict'
const { randomUUID } = require('node:crypto')
const Occhio = require('./public/occhio')
const { themes, quiz, words, numbers, icons, sayings, films, before, votes } = require('./contenuti')
const { applyLevel, settings: levelSettings } = require('./difficolta')
const modes = {
  quiz: ['⚡', 'Chi la sa, la sa', 18, 'Tocca la risposta giusta. 100 punti e fino a 50 per la velocità.'],
  draw: [
    '🎨',
    'Ma che hai disegnato?!',
    60,
    'L’artista legge la parola e dà il via dal telefono. Gli altri si prenotano e rispondono a voce. 200 punti a chi indovina, 100 a chi disegna.',
  ],
  mystery: [
    '🔎',
    'Occhio di falco',
    25,
    'L’immagine si mette a fuoco. Prenotati e rispondi a voce. Prima indovini, più punti fai!',
  ],
  number: ['🎯', 'Dai i numeri!', 30, 'Scrivi un numero. I tre più vicini vincono 300, 200 e 100 punti.'],
  vote: [
    '😂',
    'Chi di famiglia…?',
    25,
    'Vota in segreto, anche per te. Se scegli uno dei più votati vinci 100 punti.',
  ],
  final: [
    '🏆',
    'Tutto per tutto',
    25,
    'Prima scegli quanto rischiare, poi rispondi. Se sbagli o scade il tempo perdi la puntata. Senza scelta giochi per 50.',
  ],
  mime: [
    '🎭',
    'Mimo disperato',
    50,
    'Solo gesti, niente parole. Prenotati per indovinare. 200 punti a te e 100 al mimo.',
  ],
  taboo: [
    '🤐',
    'Acqua in bocca',
    50,
    'Spiega la parola senza dire le due proibite né la soluzione. In palio 200 punti per chi indovina e 100 per chi spiega.',
  ],
  film: ['🎬', 'Cinema in emoji', 30, 'Prenotati e di’ il titolo del film. Vale 200 punti.'],
  memory: [
    '🧠',
    'Memoria da elefante',
    20,
    'Guarda per 9 secondi. Poi rispondi sul telefono. Vale fino a 150 punti.',
  ],
  before: ['⏳', 'Che cosa è venuto prima?', 18, 'Scegli l’evento più antico. Vale fino a 150 punti.'],
  tf: ['🤔', 'Vero o bufala?', 15, 'Decidi se la risposta proposta è corretta. Fino a 150 punti.'],
  photo: [
    '📷',
    'Chi è di famiglia?',
    25,
    'Guarda la foto di famiglia e prenotati. Prima indovini, più punti fai!',
  ],
  proverb: ['💬', 'Parola di nonna', 22, 'Prenotati e completa il proverbio ad alta voce per 200 punti.'],
  vintage: [
    '📼',
    'Nostalgia canaglia',
    20,
    'Sfida tra generazioni. Rispondi sul telefono per un massimo di 150 punti.',
  ],
  wheel: [
    '🎡',
    'Gira la frase',
    32,
    'Le lettere si scoprono poco a poco. Prenotati e leggi la frase per intero per 200 punti.',
  ],
  song: [
    '🎧',
    'La so, la so!',
    30,
    'Ascolta il brano sulla TV. Prenotati e indovina il titolo per 200 punti.',
  ],
}
const { categories, portraits } = require('./riconoscimento')
const facts = require('./curiosita')
const performers = ['draw', 'mime', 'taboo'],
  buzzer = [...performers, 'mystery', 'film', 'photo', 'proverb', 'wheel', 'song']
const presets = {
  'Natale Olivari': { quiz: 13, photo: 21, mystery: 3, draw: 4, number: 3, vote: 3, final: 2 },
  'Solo ritratti': { photo: 49 },
  'Cena in famiglia': { quiz: 13, draw: 6, mystery: 7, number: 6, vote: 7, final: 3 },
  'Gran varietà': {
    quiz: 5,
    draw: 3,
    tf: 3,
    mime: 2,
    film: 3,
    memory: 2,
    number: 3,
    taboo: 2,
    mystery: 3,
    proverb: 2,
    vote: 3,
    wheel: 2,
    before: 2,
    vintage: 2,
    final: 3,
  },
  'Prova veloce': { quiz: 1, draw: 1, mystery: 1, number: 1, vote: 1, final: 1 },
  'Sfida a tema': { quiz: 13, tf: 4, final: 3 },
  'Famosi e animali': { mystery: 20 },
  'Curiosità di Natale': { quiz: facts.rows['Natale e tradizioni'].length },
  'Miti alla prova': { quiz: facts.items.length },
}
const shuffle = (a) => {
  a = [...a]
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const pick = (a) => a[Math.floor(Math.random() * a.length)]
function pictureOrder(photos, objects) {
  // Dividi la sequenza in fasce di dimensioni simili. In ciascuna estrai
  // una posizione per il tipo meno frequente, evitando doppioni al confine.
  const [rare, common] = photos < objects ? ['photo', 'mystery'] : ['mystery', 'photo']
  const sections = Math.min(photos, objects)
  const total = photos + objects
  const lengths = shuffle(
    Array.from({ length: sections }, (_, i) => Math.floor(total / sections) + Number(i < total % sections)),
  )
  const order = []
  for (const length of lengths) {
    const offset = order.at(-1) === rare ? 1 : 0
    const at = offset + Math.floor(Math.random() * (length - offset))
    for (let i = 0; i < length; i++) order.push(i === at ? rare : common)
  }
  return order
}
function check(ok, msg = 'Operazione non disponibile') {
  if (!ok) throw Error(msg)
}
const base = () => ({
  id: randomUUID(),
  phase: 'lobby',
  players: [],
  deck: [],
  i: -1,
  log: [],
  card: null,
  paused: false,
  board: false,
  used: [],
  auto: false,
  scale: 1,
  quiet: false,
  level: 15,
  progressive: false,
  drawSeconds: 60,
  mixed: false,
  rules: Occhio.defaults(),
  skin: 'natale',
  mistakes: {},
})
function build(config, custom, media) {
  const { plan, topics } = config
  check(
    Array.isArray(topics) && topics.length && topics.every((t) => themes.includes(t)),
    'Seleziona almeno un tema',
  )
  check(
    plan &&
      Object.keys(plan).length &&
      Object.keys(plan).every(
        (k) =>
          Object.hasOwn(modes, k) &&
          Number.isInteger(plan[k]) &&
          plan[k] > 0 &&
          plan[k] <= (k === 'photo' ? Math.max(49, media.filter((m) => m.kind === 'photo').length) : k === 'mystery' ? icons.length + portraits.length : 30),
      ),
    'Controlla le quantità nella scaletta',
  )
  const deck = [],
    bags = {},
    priority = shuffle(custom)
  function take(key, items) {
    check(items.length, 'Per questa manche carica prima almeno un file')
    if (!bags[key]?.length) {
      bags[key] = shuffle(items)
      if (key === 'photo') {
        // Mostra prima una foto per persona. Le successive seguono lo stesso ordine.
        const byName = new Map()
        for (const photo of bags[key]) {
          const name = photo.a.trim().toLocaleLowerCase('it')
          if (!byName.has(name)) byName.set(name, [])
          byName.get(name).push(photo)
        }
        const ordered = []
        // Dai la stessa probabilità di aprire la manche anche a chi ha una sola foto.
        const rotation = shuffle([...byName.values()])
        while (ordered.length < items.length) {
          for (const row of rotation) if (row.length) ordered.push(row.pop())
        }
        bags[key] = ordered.reverse()
      }
    }
    return bags[key].pop()
  }
  const groups = config.groups ?? (plan === presets['Famosi e animali'] ? Object.keys(categories).slice(1) : ['icons'])
  check(Array.isArray(groups) && (!plan.mystery || groups.length) && groups.every((k) => typeof k === 'string' && Object.hasOwn(categories, k)), 'Seleziona una categoria di immagini')
  const requested = config.specials ?? (plan === presets['Miti alla prova'] ? facts.topics
    : plan === presets['Curiosità di Natale'] || config.sheldon ? ['Natale e tradizioni'] : [])
  check(Array.isArray(requested) && requested.every((t) => facts.topics.includes(t)), 'Selezione curiosità non valida')
  const selected = facts.topics.filter((t) => requested.includes(t))
  const rotation = []
  for (let i = 0; ; i++) {
    const active = selected.filter((t) => facts.rows[t].length > i)
    if (!active.length) break
    rotation.push(...shuffle(active))
  }
  const eligible = (plan.quiz || 0) + (plan.tf || 0) + (plan.final || 0)
  const specialCount = Math.min(eligible, rotation.length)
  const slots = new Set(Array.from({ length: specialCount }, (_, i) =>
    Math.floor(((i + 0.5) * eligible) / specialCount)))
  let questionIndex = 0
  const pool = Object.keys(quiz).flatMap((t) => quiz[t].map((line) => ({ topic: t, row: line.split('|') })))
  let recognition = []
  function nextPicture() {
    if (!recognition.length) {
      // Un giro per categoria prima di ripescare, poi esaurisci le categorie più grandi.
      const queues = [...new Set(groups)].map((key) => shuffle(key === 'icons'
        ? icons.map(([pic, a]) => ({ q: 'Che cos’è?', pic, a }))
        : portraits.filter((x) => x.group === key).map(({ file, group, a }) => ({
            file, a, topic: categories[group], q: group === 'animals' ? 'Che animale è?' : 'Chi è nella foto?',
          }))))
      while (queues.some((q) => q.length)) {
        for (const q of shuffle(queues)) if (q.length) recognition.push(q.pop())
      }
    }
    return recognition.shift()
  }
  function make(k) {
    const isQuiz = ['quiz', 'tf', 'final'].includes(k)
    const special = isQuiz && slots.has(questionIndex++)
    let topic = special ? rotation.shift()
      : take(performers.includes(k) ? 'actorTopics' : isQuiz ? 'themes' : k + 'Topics', topics)
    if (['quiz', 'final', 'tf', 'vintage'].includes(k)) {
      if (k === 'vintage') topic = 'Nostalgia'
      const index = priority.findIndex((x) => x.topic === topic)
      const card =
        index < 0
          ? take(
              'quiz' + topic,
              pool.filter((x) => x.topic === topic),
            )
          : priority.splice(index, 1)[0]
      let [q, a, ...rest] = card.row
      if (k === 'tf') {
        const proposed = pick([a, pick(rest)])
        return {
          q: q + ' → ' + proposed + ' … giusto?',
          options: ['Vero', 'Falso'],
          a: proposed === a ? 'Vero' : 'Falso',
          note: a,
          custom: index >= 0,
          topic,
        }
      }
      return { q, a, options: shuffle([a, ...rest]), topic, custom: index >= 0 }
    }
    if (performers.includes(k)) {
      let [a, ...ban] = take('act' + topic, words[topic].split('|')).split(',')
      return {
        topic,
        q: { draw: 'Indovina il disegno', mime: 'Indovina il mimo', taboo: 'Indovina la parola' }[k],
        a,
        ban,
      }
    }
    if (k === 'number') {
      const [t, q, n] = take(
        k,
        numbers.filter((s) => topics.includes(s.split('|')[0])),
      ).split('|')
      return { topic: t, q, a: +n }
    }
    if (k === 'vote') return { q: take(k, votes), a: '' }
    if (k === 'mystery') return nextPicture()
    if (['photo', 'song'].includes(k)) {
      const { id, a } = take(
        k,
        media.filter((m) => m.kind === k),
      )
      return { q: k === 'photo' ? 'Chi è nella foto?' : 'Come si chiama il brano?', file: id, a }
    }
    if (k === 'film') {
      const [pic, a] = take(k, films).split('|')
      return { q: 'Che film è?', pic, a }
    }
    if (k === 'before') {
      const [a, b] = take(k, before).split('|')
      return { q: 'Quale evento è avvenuto prima?', options: shuffle([a, b]), a }
    }
    if (k === 'memory') {
      const set = shuffle(icons).slice(0, 12),
        j = Math.floor(Math.random() * 9)
      return {
        q:
          'Che cosa c’era ' +
          [
            'in alto a sinistra',
            'in alto al centro',
            'in alto a destra',
            'al centro a sinistra',
            'proprio al centro',
            'al centro a destra',
            'in basso a sinistra',
            'in basso al centro',
            'in basso a destra',
          ][j] +
          '?',
        pic: set.slice(0, 9).map((x) => x[0]),
        a: set[j][1],
        options: shuffle([set[j][1], ...set.slice(9).map((x) => x[1])]),
      }
    }
    let a = take('sayings', sayings)
    return {
      a,
      q:
        k === 'wheel'
          ? 'Completa la frase'
          : a
              .split(' ')
              .slice(0, Math.ceil(a.split(' ').length / 2))
              .join(' ') + '…',
      order: shuffle([...new Set(a.toUpperCase().match(/[A-ZÀ-Ü]/g))]),
    }
  }
  // Una sola manche, anche quando il conduttore tiene separati gli altri giochi.
  // Sorteggiamo i tipi prima delle carte per conservare la rotazione dei familiari.
  const gallery = !!(plan.photo && plan.mystery)
  const list = Object.keys(plan).filter((k) => !gallery || k !== 'mystery')
  for (const [index, mode] of list.entries()) {
    const combined = gallery && mode === 'photo'
    const turns = combined ? pictureOrder(plan.photo, plan.mystery) : Array(plan[mode]).fill(mode)
    for (const [offset, k] of turns.entries()) {
      deck.push({
        k,
        round: index + 1,
        j: offset + 1,
        total: turns.length,
        gallery: combined,
        seconds: Math.round(modes[k][2] * config.scale),
        ...make(k),
      })
    }
  }
  return deck
}
function remaining(g) {
  return g.paused || g.buzz ? g.left : Math.max(0, g.until - Date.now())
}
function startPhase(g, p, seconds = 0) {
  Object.assign(g, {
    phase: p,
    paused: false,
    board: false,
    buzz: null,
    duration: seconds * 1000,
    until: Date.now() + seconds * 1000,
    left: 0,
    stamp: randomUUID(),
  })
}
function mix(g, enabled) {
  check(typeof enabled === 'boolean')
  const startingLevel = levelSettings(g).level
  const start = g.i + 1
  const pool = g.deck.slice(start)
  let rest = []
  const groups = new Map()
  const groupOf = (card) => (card?.gallery ? 'gallery' : card?.k)
  for (const card of pool) {
    const key = groupOf(card)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(card)
  }
  if (enabled) {
    const final = groups.get('final') || []
    groups.delete('final')
    let prev = groupOf(g.card)
    while (groups.size) {
      const keys = shuffle([...groups.keys()])
      const choices = keys.filter((k) => k !== prev)
      const dominant = choices.find(
        (k) => groups.get(k).length * 2 >= pool.length - final.length - rest.length,
      )
      const k = dominant ?? choices[0] ?? keys[0]
      rest.push(groups.get(k).shift())
      if (groups.get(k).length === 0) groups.delete(k)
      prev = k
    }
    rest.push(...final)
  } else rest = pool.sort((a, b) => a.round - b.round || a.j - b.j)
  g.deck.splice(start, pool.length, ...rest)
  g.mixed = enabled
  // Mantieni l'aumento progressivo anche se cambia l'ordine.
  if (g.progressive) applyLevel(g, startingLevel, true)
}
function advance(g, online, skipRound = false) {
  let old = g.card
  if (skipRound && g.mixed) g.deck = g.deck.filter((c, i) => i <= g.i || c.round !== old.round)
  do {
    g.card = g.deck[++g.i]
  } while (skipRound && g.card && g.card.round === old?.round)
  g.answers = {}
  g.photoRules = g.rules.photos
  g.mistakes = {}
  g.offer = null
  g.bets = {}
  g.lines = []
  g.blocked = []
  g.actor = null
  g.outcome = null
  if (!g.card) {
    g.card = null
    startPhase(g, 'end')
    return
  }
  if (performers.includes(g.card.k)) {
    const all = g.players.filter((p) => online.has(p.id))
    chooseActor(g, all.length ? all : g.players)
  }
  if (g.card.j === 1) startPhase(g, 'intro', 12)
  else play(g, true)
}
function chooseActor(g, arr) {
  let candidates = arr.filter((p) => !g.used.includes(p.id))
  if (!candidates.length) {
    candidates = arr
    g.used = []
  }
  g.actor = pick(candidates)?.id || null
  if (g.actor) g.used.push(g.actor)
}
function play(g, fresh = false) {
  const k = g.card.k
  if (k === 'draw') startPhase(g, 'prepare')
  else if (k === 'final' && (fresh || g.phase !== 'bet')) startPhase(g, 'bet', 15 * g.scale)
  else if (k === 'memory' && (fresh || g.phase !== 'watch')) startPhase(g, 'watch', 9 * g.scale)
  else startPhase(g, 'live', g.card.seconds)
}
function ready(g, id) {
  check(
    g.phase === 'prepare' && g.card?.k === 'draw' && id && g.actor === id && !g.board,
    'Solo chi disegna può dare il via',
  )
  startPhase(g, 'live', g.card.seconds)
}
function setDrawingTime(g, seconds) {
  check(
    Number.isInteger(seconds) && seconds >= 10 && seconds <= 600,
    'Scegli una durata tra 10 e 600 secondi',
  )
  if (g.card?.k === 'draw' && g.phase === 'live') {
    const elapsed = g.duration - remaining(g)
    const left = seconds * 1000 - elapsed
    check(left > 0, 'Durata già superata. Scegli più secondi o chiudi il turno.')
    g.duration = seconds * 1000
    g.left = left
    g.until = Date.now() + left
  }
  g.drawSeconds = seconds
  for (const card of g.deck.slice(Math.max(0, g.i))) if (card.k === 'draw') card.seconds = seconds
  if (g.card?.k === 'draw') g.card.seconds = seconds
}
function award(g, id, delta, reason, stat = '') {
  const p = g.players.find((x) => x.id === id)
  if (!p) return
  p.score += delta
  g.log.push({ id, delta, reason, stat, i: g.i, when: Date.now() })
}
function canReact(g, id) {
  return (
    ['lobby', 'result', 'end'].includes(g.phase) ||
    (g.phase === 'live' && Occhio.active(g) && g.rules.emoji && !!g.mistakes[id])
  )
}
function buzz(g, id, quote) {
  const left = remaining(g)
  check(g.phase === 'live' && !g.paused && !g.buzz && !g.board && left > 0, 'Prenotazione chiusa')
  check(id !== g.actor && !g.blocked.includes(id), 'Hai già tentato')
  let offer = null
  if (Occhio.active(g)) {
    const record = g.mistakes[id]
    const count = record?.count || 0
    check(count <= g.rules.limit, 'Tentativi terminati')
    offer = Occhio.price(g.rules, left / g.duration, count)
    if (count) {
      check(quote && g.duration - left >= record.waitUntil, 'Aspetta il conto alla rovescia per riprovare')
      check(
        ['errors', 'fee', 'prize', 'penalty'].every((k) => quote[k] === offer[k]),
        'Quota cambiata. Controlla il prezzo e riprova.',
      )
      if (offer.fee) award(g, id, -offer.fee, 'Nuovo tentativo · ' + modes[g.card.k][1], 'retry')
    } else check(!quote, 'Prenotazione scaduta')
  } else check(!quote)
  g.offer = offer
  g.left = left
  g.buzz = id
}
function retry(g, id, quote) {
  check(Occhio.active(g) && g.mistakes[id] && quote, 'Riprova non disponibile')
  buzz(g, id, quote)
}
function settleMistake(g) {
  const id = g.buzz
  if (!Occhio.active(g)) g.blocked.push(id)
  else {
    const penalty = (g.offer || Occhio.price(g.rules, g.left / g.duration)).penalty
    if (penalty) award(g, id, -penalty, 'Errore · ' + modes[g.card.k][1], 'penalty')
    g.mistakes[id] = {
      count: (g.mistakes[id]?.count || 0) + 1,
      penalty,
      waitUntil: g.duration - g.left + 1000 * g.rules.delay,
    }
  }
  g.offer = null
  g.buzz = null
  g.until = Date.now() + g.left
  if (
    !g.players.some(
      (x) =>
        x.id !== g.actor &&
        !g.blocked.includes(x.id) &&
        (!Occhio.active(g) || (g.mistakes[x.id]?.count || 0) <= g.rules.limit),
    )
  )
    settle(g)
}
function settle(g, winner) {
  const c = g.card,
    k = c.k,
    arr = Object.entries(g.answers),
    out = { a: c.a, note: c.note, rows: [] }
  const add = (id, delta, value, stat) => {
    out.rows.push({ id, delta, value })
    if (delta) award(g, id, delta, modes[k][1], stat)
  }
  if (k === 'vote') {
    let counts = {}
    for (const [, r] of arr) counts[r.v] = (counts[r.v] || 0) + 1
    const best = Math.max(0, ...Object.values(counts))
    out.votes = Object.entries(counts).sort((a, b) => b[1] - a[1])
    const tops = g.players.filter((p) => counts[p.id] === best)
    out.a =
      tops.length > 2
        ? 'Pari merito in ' + tops.length + '!'
        : tops.map((p) => p.name).join(' · ') || 'Nessun voto'
    for (const [id, r] of arr) if (counts[r.v] === best) add(id, 100, null, 'vote')
  } else if (k === 'number') {
    arr.sort((a, b) => Math.abs(a[1].v - c.a) - Math.abs(b[1].v - c.a))
    let rank = 0,
      dist
    arr.forEach(([id, r], i) => {
      let d = Math.abs(r.v - c.a)
      if (d !== dist) {
        rank = i
        dist = d
      }
      add(id, [300, 200, 100][rank] || 0, r.v, 'near')
    })
  } else if (buzzer.includes(k)) {
    if (winner) {
      let points =
        g.offer?.prize ??
        (['mystery', 'photo'].includes(k)
          ? [300, 200, 100, 50][Math.min(3, Math.floor((1 - remaining(g) / g.duration) * 4))]
          : 200)
      add(winner, points, null, 'buzz')
      if (g.actor) add(g.actor, 100, null, 'actor')
    }
  } else {
    for (const { id } of g.players) {
      let r = g.answers[id],
        correct = r && c.options[r.v] === c.a
      if (k === 'final' && (r || g.bets[id]))
        add(id, (g.bets[id] || 50) * (correct ? 1 : -1), null, correct ? 'hit' : 'miss')
      else if (correct) add(id, 100 + Math.round(50 * r.ratio), null, 'hit')
    }
    out.rows.sort((a, b) => b.delta - a.delta)
    out.counts = c.options.map((_, j) => arr.filter(([, r]) => r.v === j).length)
  }
  if (Occhio.active(g)) {
    // I costi sono già nel registro. Mostriamo il saldo del turno senza addebitarli di nuovo.
    const entries = g.log.filter((x) => x.i === g.i && !x.cancelled && ['penalty', 'retry'].includes(x.stat))
    for (const id of new Set(entries.map((x) => x.id))) {
      let row = out.rows.find((x) => x.id === id)
      if (!row) {
        row = { id, delta: 0 }
        out.rows.push(row)
      }
      row.delta += entries.filter((x) => x.id === id).reduce((sum, x) => sum + x.delta, 0)
    }
    out.winner = winner || null
  }
  g.offer = null
  g.outcome = out
  startPhase(g, 'result', facts.lookup(c) ? 18 : 10)
}
function answer(g, id, v) {
  const left = remaining(g)
  check(!g.paused && !g.buzz && left > 0, 'Tempo scaduto o gioco fermo')
  const c = g.card
  if (g.phase === 'bet') {
    check([50, 100, 200, 500].includes(v))
    g.bets[id] = v
    return
  }
  check(g.phase === 'live')
  if (buzzer.includes(c.k)) {
    return buzz(g, id)
  }
  if (c.k === 'number')
    check(Number.isInteger(v) && v >= 0 && v <= 99999999, 'Inserisci un numero intero positivo o zero')
  else if (c.k === 'vote') check(g.players.some((p) => p.id === v))
  else check(Number.isInteger(v) && v >= 0 && v < c.options.length)
  // Una nuova scelta sostituisce la precedente. I tocchi identici conservano il bonus.
  if (g.answers[id]?.v !== v) g.answers[id] = { v, ratio: left / g.duration }
}
function toggle(g) {
  check(g.duration && !g.buzz)
  if (g.paused) g.until = Date.now() + g.left
  else g.left = remaining(g)
  g.paused = !g.paused
}
function command(g, op, data, online) {
  const p = g.phase,
    c = g.card
  switch (op) {
    case 'skin':
      check(typeof data === 'string' && Object.hasOwn(Occhio.themes, data), 'Tema non valido')
      g.skin = data
      break
    case 'rules':
      g.rules = Occhio.validate(data)
      if (g.phase === 'intro') g.photoRules = g.rules.photos
      break
    case 'go':
      check(!g.buzz)
      if (['intro', 'bet', 'watch'].includes(p)) play(g)
      else if (p === 'live') settle(g)
      else if (p === 'result') advance(g, online)
      else check(false)
      break
    case 'yes':
    case 'no':
      check(p === 'live' && g.buzz && data === g.buzz)
      if (op === 'yes') settle(g, g.buzz)
      else settleMistake(g)
      break
    case 'pause':
      toggle(g)
      break
    case 'extra':
    case 'extra30': {
      check(g.duration && (g.auto || !['intro', 'result'].includes(p)), 'Questa fase è manuale')
      const delay = op === 'extra30' ? 30000 : 10000
      g.duration += delay
      g.until += delay
      g.left += delay
      break
    }
    case 'drawSeconds':
      setDrawingTime(g, data)
      break
    case 'level':
      applyLevel(g, data.level, data.progressive)
      break
    case 'mix':
      mix(g, data)
      break
    case 'auto':
      g.auto = !g.auto
      if (g.auto && ['intro', 'result'].includes(p)) g.until = Date.now() + g.duration
      break
    case 'board':
      check(!g.buzz)
      if (g.duration && !g.paused) toggle(g)
      g.board = !g.board
      break
    case 'skip':
    case 'nextMode':
      check(c)
      advance(g, online, op === 'nextMode')
      break
    case 'change': {
      check(g.actor && !g.buzz && ['intro', 'prepare', 'live'].includes(p))
      let a = g.players.filter((x) => online.has(x.id) && x.id !== g.actor)
      check(a.length, 'Serve un altro concorrente connesso')
      // Cambia anche la parola dopo averla svelata al primo artista.
      if (['prepare', 'live'].includes(p)) {
        const [word, ...ban] = pick(words[c.topic].split('|').filter((x) => x.split(',')[0] !== c.a)).split(
          ',',
        )
        c.a = word
        c.ban = ban
        g.blocked = []
      }
      chooseActor(g, a)
      g.lines = []
      if (p === 'live' || p === 'prepare') play(g)
      break
    }
    case 'score':
      check(
        g.players.some((x) => x.id === data.id) &&
          Number.isInteger(data.delta) &&
          Math.abs(data.delta) <= 10000 &&
          data.delta,
      )
      award(g, data.id, data.delta, 'Regia', 'manual')
      break
    case 'undo': {
      let h = g.log.findLast((x) => !x.cancelled && x.stat !== 'undo' && g.players.some((p) => p.id === x.id))
      check(h, 'Nessun punto da annullare')
      h.cancelled = true
      award(g, h.id, -h.delta, 'Storno', 'undo')
      break
    }
    case 'remove':
      check(['lobby', 'result'].includes(p) && g.players.some((x) => x.id === data))
      g.players = g.players.filter((x) => x.id !== data)
      break
    case 'finish':
      check(c)
      g.card = null
      g.lines = []
      startPhase(g, 'end')
      break
    default:
      check(false)
  }
}
module.exports = {
  retry,
  canReact,
  mix,
  ready,
  setDrawingTime,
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
}
