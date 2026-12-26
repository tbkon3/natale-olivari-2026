const assert = require('node:assert/strict')
const {
  base,
  build,
  advance,
  ready,
  command,
  answer,
  modes,
  themes,
  presets,
  remaining,
  buzzer,
} = require('./motore')
const { quiz, numbers } = require('./contenuti')
const online = new Set(['uno', 'due', 'tre', 'quattro']),
  clone = structuredClone
for (const rows of Object.values(quiz)) for (let row of rows) assert.equal(new Set(row.split('|')).size, 5)
console.log('Schede quiz', Object.values(quiz).flat().length)
for (let plan of [...Object.values(presets), Object.fromEntries(Object.keys(modes).map((k) => [k, 3]))]) {
  let g = base()
  g.players = [...online].map((id) => ({ id, name: id, score: 0 }))
  g.deck = build(
    { plan, topics: themes, scale: 1 },
    [],
    [
      { kind: 'photo', a: 'Zio', id: 1 },
      { kind: 'song', a: 'Ciao', id: 2 },
    ],
  )
  advance(g, online)
  const doIt = (op, d) => command(g, op, d, online)
  let i = 0
  while (g.phase !== 'end') {
    assert.equal(g.i, i++)
    if (g.phase === 'intro') doIt('go')
    const k = g.card.k
    if (k === 'draw') {
      assert.equal(g.phase, 'prepare')
      assert.equal(g.duration, 0)
      const other = [...online].find((x) => x !== g.actor)
      assert.throws(() => ready(g, other))
      assert.throws(() => answer(g, other, true))
      assert.throws(() => doIt('go'))
      const oldWord = g.card.a,
        oldArtist = g.actor
      doIt('change')
      assert.notEqual(g.card.a, oldWord)
      assert.notEqual(g.actor, oldArtist)
      assert.throws(() => ready(g, oldArtist))
      ready(g, g.actor)
      assert.throws(() => ready(g, g.actor))
    }
    if (k === 'final') {
      assert.equal(g.phase, 'bet')
      answer(g, 'uno', 50)
      answer(g, 'uno', 500)
      answer(g, 'due', 200)
      doIt('go')
    }
    if (k === 'memory') {
      assert.equal(g.phase, 'watch')
      doIt('go')
    }
    assert.equal(g.phase, 'live')
    doIt('pause')
    assert.throws(() => answer(g, 'uno', 0))
    doIt('extra')
    doIt('pause')
    if (buzzer.includes(k)) {
      let [a, b] = [...online].filter((x) => x !== g.actor)
      if (g.actor) assert.throws(() => answer(g, g.actor, true))
      answer(g, a, true)
      assert.throws(() => answer(g, b, true))
      doIt('no', a)
      assert.throws(() => answer(g, a, true))
      answer(g, b, true)
      doIt('yes', b)
      assert.equal(g.outcome.rows[0].delta, ['mystery', 'photo'].includes(k) ? 300 : 200)
    } else {
      if (k === 'vote') {
        answer(g, 'uno', 'tre')
        for (let id of online) answer(g, id, id === 'uno' ? 'due' : 'tre')
      } else if (k === 'number') {
        let v = g.card.a
        answer(g, 'uno', 0)
        answer(g, 'uno', v - 1)
        answer(g, 'due', v + 1)
        answer(g, 'tre', v + 5)
      } else {
        const j = g.card.options.indexOf(g.card.a)
        assert(j >= 0)
        answer(g, 'uno', (j + 1) % g.card.options.length)
        g.until = Date.now() + g.duration / 2
        answer(g, 'uno', j)
        assert.equal(Math.round(g.answers.uno.ratio * 50), 25)
        answer(g, 'tre', j)
        const ratio = g.answers.tre.ratio
        g.until = Date.now() + 1000
        answer(g, 'tre', j)
        assert.equal(g.answers.tre.ratio, ratio)
        assert.equal(Object.keys(g.answers).length, 2)
        assert.throws(() => answer(g, 'tre', -1))
      }
      g.until = Date.now() - 1
      assert.throws(() => answer(g, 'uno', 0))
      doIt('go')
      assert.throws(() => answer(g, 'uno', 0))
      if (k === 'number')
        assert.deepEqual(
          g.outcome.rows.map((r) => r.delta),
          [300, 300, 100],
        )
      if (k === 'vote') assert.deepEqual(g.outcome.votes[0], ['tre', 3])
      if (k === 'final')
        assert.deepEqual(
          g.outcome.rows.map((r) => r.delta),
          [500, 50, -200],
        )
    }
    assert.equal(g.phase, 'result')
    doIt('go')
  }
  assert.equal(i, g.deck.length)
  let score = g.players[0].score
  doIt('score', { id: 'uno', delta: -35 })
  assert.equal(g.players[0].score, score - 35)
  doIt('undo')
  assert.equal(g.players[0].score, score)
  for (let p of g.players)
    assert.equal(
      p.score,
      g.log.filter((x) => x.id === p.id).reduce((a, b) => a + b.delta, 0),
    )
  console.log('OK', i, 'turni', Object.keys(plan).length, 'manche')
}
for (let t of themes) {
  let deck = build(
    { plan: { quiz: 7, draw: 2, mime: 1, number: 1, tf: 2, final: 1 }, topics: [t], scale: 1 },
    [],
    [],
  )
  assert(deck.every((x) => x.topic === t))
  assert.equal(new Set(deck.slice(0, 7).map((x) => x.q)).size, 7)
}
console.log('Tutti i temi OK')
const difficulty = require('./difficolta')
const { mix, setDrawingTime } = require('./motore')
{
  const { portraits, categories } = require('./riconoscimento')
  const groups = Object.keys(categories).filter((k) => k !== 'icons')
  const make = (n, selected) => build({ plan: { mystery: n }, scale: 1, topics: themes, groups: selected }, [], [])
  assert.equal(portraits.length, 20)
  for (const p of portraits) {
    assert(p.fact && p.tag && p.a && groups.includes(p.group))
    const bytes = require('node:fs').readFileSync(__dirname + '/contenuti/riconoscimento/' + p.file + '.' + p.ext)
    assert.equal(bytes.readUInt16BE(0), p.ext === 'png' ? 0x8950 : 0xffd8)
  }
  for (const id of groups) {
    const subset = make(5, [id])
    assert(subset.every((c) => c.topic === categories[id]))
    assert.equal(new Set(subset.map((c) => c.file)).size, 5)
  }
  const all = make(56, ['icons', ...groups])
  assert.equal(new Set(all.map((c) => c.file || c.pic)).size, 56)
  assert.equal(new Set(all.slice(0, 5).map((c) => c.topic)).size, 5)
  assert.throws(() => make(1, []))
  assert.throws(() => make(1, ['invalid']))
  const special = base()
  const facts = require('./curiosita')
  const names = portraits.map((p) => p.a)
  for (const name of ['Sylvester Stallone', 'Alvaro Vitali', 'Tom Cruise', 'Freddie Mercury', 'Rihanna'])
    assert(names.includes(name))
  const pack = (plan, specials) => build({plan, scale: 1, topics: ['Natale'], specials}, [], [])
  const christmas = pack(presets['Curiosità di Natale'])
  assert.equal(christmas.length, 3)
  assert(christmas.every((c) => facts.lookup(c).signature.includes('Sheldon Cooper')))
  special.deck = pack({...presets['Miti alla prova']}, facts.topics)
  assert.equal(special.deck.length, 16)
  const [iss] = pack({quiz: 1}, ['Spazio e gravità'])
  const [euro] = pack({quiz: 1}, ['Euro digitale'])
  assert.match(facts.lookup(iss).why, /90%/)
  assert.match(euro.a, /test con utenti selezionati/)
  assert.match(facts.lookup(euro).why, /data per tutti è ancora da decidere/)
  const [invoice] = pack({quiz: 1}, ['Fisco e burocrazia'])
  assert.match(invoice.a, /^No, basta la conservazione digitale a norma/)
  assert.match(facts.lookup(invoice).why, /sola consultazione non basta/)
  assert(facts.items.every((x) => x.why && x.signature && !/sheldon/i.test(x.row + x.topic + x.why)))
  assert.throws(() => pack({quiz: 3}, ['inesistente']))
  for (const topic of facts.topics) {
    const single = pack({quiz: 12}, [topic])
    assert.equal(single.filter((c) => c.topic === topic).length, facts.rows[topic].length)
  }
  for (const plan of [{quiz: 1}, {tf: 2}, {final: 3}, {quiz: 13, tf: 4, final: 3}]) {
    const mixed = pack(plan, facts.topics)
    const specialCards = mixed.filter(facts.lookup)
    assert.equal(specialCards.length, Math.min(facts.items.length, mixed.length))
    assert.equal(new Set(specialCards.map((c) => c.q.split(' → ')[0])).size, specialCards.length)
    assert(mixed.every((c) => c.topic === 'Natale' || facts.lookup(c)))
    difficulty.applyLevel({ ...base(), deck: mixed }, 15, true)
    assert(specialCards.every(facts.lookup))
  }
  for (const level of difficulty.levels) {
    difficulty.applyLevel(special, level, false)
    assert.equal(new Set(special.deck.map((c) => c.q.split(' → ')[0])).size, facts.items.length)
    for (const c of special.deck) {
      assert.equal(facts.lookup(c).row.split('|')[1], c.a)
      assert.equal(c.level, level)
      assert(c.options.includes(c.a))
      assert.equal(new Set(c.options).size, c.options.length)
    }
  }
  console.log('20 immagini, categorie, 16 curiosità con fonti e difficoltà OK')
}
for (const topic of themes) {
  const rows = quiz[topic]
  assert(rows.length >= 20)
  assert.equal(difficulty.alternatives[topic].length, rows.length)
  assert.equal(new Set(rows.map((row) => row.split('|')[0])).size, rows.length)
  for (const alt of difficulty.alternatives[topic]) {
    assert.equal(alt.split('|').length, 3)
    assert(alt.split('|').every((s) => s.trim()))
  }
  const challenge = base()
  challenge.deck = build({ plan: presets['Sfida a tema'], topics: [topic], scale: 1 }, [], [])
  assert.equal(challenge.deck.length, 20)
  assert(challenge.deck.every((c) => c.topic === topic))
  assert.equal(new Set(challenge.deck.map((c) => c.q.split(' → ')[0])).size, 20)
  difficulty.applyLevel(challenge, 0, true)
  assert.equal(new Set(challenge.deck.map((c) => c.q.split(' → ')[0])).size, 20)
  const count = numbers.filter((row) => row.startsWith(topic + '|')).length
  assert(count >= 3)
  const g = base()
  g.deck = build(
    {
      plan: { quiz: rows.length, tf: rows.length, number: count, memory: 3, proverb: 3 },
      topics: [topic],
      scale: 1,
    },
    [],
    [],
  )
  const orig = clone(g.deck)
  for (const level of [0, 15, 30, 45, 0]) {
    difficulty.applyLevel(g, level, false)
    for (const [i, c] of g.deck.entries()) {
      assert.equal(c.level, level)
      if (c.options) {
        assert.equal(new Set(c.options).size, c.options.length, JSON.stringify(c))
        assert(c.options.includes(c.a))
        assert(!c.options.includes(undefined))
      }
      if (c.k === 'number') {
        assert(Number.isInteger(c.a))
        if (level) assert.notEqual(c.q, orig[i].q)
      }
      if (c.k === 'tf') assert.equal(c.q.endsWith(' → ' + c.note + ' … giusto?'), c.a === 'Vero')
      if (!level) {
        assert.equal(c.q, orig[i].q)
        assert.equal(c.a, orig[i].a)
        assert.deepEqual(c.options, orig[i].options)
      }
    }
  }
}
for (let run = 0; run < 30; run++) {
  const g = base()
  g.deck = build({ plan: presets['Cena in famiglia'], topics: themes, scale: 1 }, [], [])
  difficulty.applyLevel(g, 15, true)
  const original = g.deck.map((c) => c.k + ':' + c.j)
  advance(g, online)
  command(g, 'go', null, online)
  const card = clone(g.card)
  for (let enabled of [true, false, true, false]) {
    mix(g, enabled)
    assert.deepEqual(g.card, card)
    assert(g.deck.slice(-3).every((c) => c.k === 'final'))
    if (enabled) for (let i = 1; i < g.deck.length - 3; i++) assert.notEqual(g.deck[i].k, g.deck[i - 1].k)
    assert.deepEqual(g.deck.map((c) => c.k + ':' + c.j).sort(), [...original].sort())
    const series = g.deck.filter((c) => c.level != null).map((c) => c.level)
    assert.equal(series[0], 15)
    assert.equal(series.at(-1), 45)
    assert.deepEqual(
      series,
      [...series].sort((a, b) => a - b),
    )
    if (!enabled)
      assert.deepEqual(
        g.deck.map((c) => c.k + ':' + c.j),
        original,
      )
  }
  difficulty.applyLevel(g, 45, false)
  assert.deepEqual(g.card, card)
  assert.equal(g.deck[1].level, 45)
  assert.throws(() => difficulty.applyLevel(g, 55, false))
  assert.throws(() => setDrawingTime(g, -1))
  setDrawingTime(g, 78)
  assert(g.deck.filter((c) => c.k === 'draw').every((c) => c.seconds === 78))
}
console.log('Difficoltà, progressione, tempo di disegno e ordine dei giochi OK')
{
  const { DatabaseSync } = require('node:sqlite')
  const seed = new DatabaseSync(require('node:path').join(__dirname, 'contenuti/ritratti.sqlite'), {
    readOnly: true,
  })
  const media = seed.prepare("SELECT id, kind, a FROM media WHERE kind='photo'").all()
  seed.close()
  assert.equal(media.length, 61)
  assert.equal(media.filter(c => c.a === 'Alboni').length, 4)
  assert.equal(new Set(media.map(c => c.a)).size, 30)
  // Simula un archivio già in uso con un contenuto personale.
  const aggiorna = require('./ritratti')
  const locale = new DatabaseSync(':memory:')
  locale.exec('CREATE TABLE media (id TEXT PRIMARY KEY, kind TEXT, a TEXT, bytes BLOB)')
  locale.exec("INSERT INTO media VALUES ('locale','photo','Personale',X'00')")
  aggiorna(locale)
  const names = () => locale.prepare('SELECT a FROM media ORDER BY a').all().map(row => row.a)
  assert.deepEqual(names(), ['Alboni', 'Ana', 'Bedo', 'Ciccio', 'Claudia Capuzzo', 'Cosmina', 'Gigi',
    'Luca Capuzzo', 'Luisa', 'Mara Burato', 'Personale', 'Piccolo', 'Riky'])
  locale.exec("DELETE FROM media WHERE a='Luca Capuzzo'")
  aggiorna(locale)
  assert.equal(names().length, 12)
  assert(!names().includes('Luca Capuzzo'))
  locale.close()
  const make = (plan) => build({ plan, topics: themes, scale: 1 }, [], media)
  const photos = make(presets['Solo ritratti'])
  assert.equal(photos.length, media.length)
  assert.equal(new Set(photos.map((c) => c.file)).size, media.length)
  assert.equal(new Set(photos.slice(0, 30).map((c) => c.a)).size, 30)
  assert(photos.every((c) => c.k === 'photo' && !c.pic))
  const seen = new Set()
  for (let run = 0; run < 100; run++) {
    const g = base()
    g.deck = make(presets['Natale Olivari'])
    mix(g, true)
    const images = g.deck.filter((c) => c.gallery)
    const people = images.filter((c) => c.k === 'photo')
    const objects = images.filter((c) => c.k === 'mystery')
    assert.equal(g.deck.length, 60)
    assert.equal(images.length, 26)
    assert(images.every((c, i) => c.total === 26 && c.j === i + 1 && c.round === images[0].round))
    assert.equal(new Set(people.map((c) => c.file)).size, 21)
    assert.equal(new Set(people.map((c) => c.a)).size, 21)
    assert.equal(new Set(objects.map((c) => c.file || c.pic)).size, 5)
    assert.equal(new Set(objects.map((c) => c.topic)).size, 5)
    assert(objects[0].j <= 6 && objects[4].j >= 21)
    assert(g.deck.slice(-2).every((c) => c.k === 'final'))
    seen.add(images.map((c) => c.file || c.pic).join(','))
    mix(g, false)
    assert.deepEqual(
      g.deck.filter((c) => c.gallery),
      images,
    )
    g.i = g.deck.indexOf(images[0])
    g.card = images[0]
    mix(g, true)
    advance(g, online, true)
    assert(g.deck.slice(g.i).every((c) => !c.gallery))
  }
  assert(seen.size > 1)
  for (const [photo, mystery] of [
    [1, 1],
    [1, 30],
    [20, 1],
    [20, 20],
    [20, 30],
  ]) {
    const cards = make({ photo, mystery })
    assert.equal(cards.filter((c) => c.file).length, photo)
    assert.equal(cards.filter((c) => c.pic).length, mystery)
  }
  console.log('Foto di famiglia e illustrazioni · 100 partite miste e modalità solo foto OK')
}
