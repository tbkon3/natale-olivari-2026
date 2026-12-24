'use strict'
// Confronto riproducibile, eseguibile senza dipendenze con node test-occhio.cjs.
const assert = require('node:assert/strict')
const O = require('./public/occhio')
const base = O.defaults(),
  candidates = []
// Probabilità minime desiderate per rendere conveniente ogni prenotazione.
// Con tentativi sempre più costosi, tirare a caso deve diventare sconveniente.
const targets = [0.15, 0.25, 1 / 3]
for (let miss = 5; miss <= 35; miss += 5)
  for (let retry = 5; retry <= 25; retry += 5)
    for (let step = 0; step <= 15; step += 5) {
      const r = { ...base, miss, retry, step }
      let cost = 0,
        loss = 0
      for (const ratio of [0.99, 0.74, 0.49, 0.24]) {
        let maxLoss = 0
        for (let i = 0; i < 3; i++) {
          let { prize, penalty, fee } = O.price(r, ratio, i)
          const balance = (penalty + fee) / (prize + penalty)
          cost += (targets[i] - balance) ** 2
          maxLoss += (penalty + fee) / prize
        }
        loss = Math.max(loss, maxLoss)
      }
      candidates.push({ miss, retry, step, loss, cost })
    }
const best = candidates.filter((r) => r.loss <= 1).sort((a, b) => a.cost - b.cost)
console.log(
  candidates.length,
  'combinazioni. Prime tre con perdita massima non superiore al premio a fascia costante:',
)
console.table(best.slice(0, 3))
for (const key of ['miss', 'retry', 'step']) assert.equal(base[key], best[0][key])
// Stesse sequenze di numeri casuali per i profili, premi discendenti e attesa inclusa.
function simulate(probability) {
  let seed = 127,
    total = 0,
    wins = 0,
    attempts = 0
  function rng() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 10000; i++) {
    let t = rng() * 24
    const trials = [rng(), rng(), rng()]
    for (let j = 0; j <= base.limit && t < 25; j++, t += base.delay) {
      let { prize, penalty, fee } = O.price(base, 1 - t / 25, j)
      total -= fee
      attempts++
      if (trials[j] < probability) {
        total += prize
        wins++
        break
      }
      total -= penalty
    }
  }
  return { probability, attempts, wins, average: total / 10000 }
}
const trials = [0.1, 0.25, 0.5, 0.75].map(simulate)
console.table(trials)
assert(trials[0].average < 0 && trials[2].average > 0)

const M = require('./motore')
const online = new Set(['a', 'b'])
const run = (g, op, d) => M.command(g, op, d, online)
function open(k = 'mystery') {
  const g = M.base()
  g.players = [...online].map((id) => ({ id, score: 0 }))
  g.deck = M.build({ plan: { [k]: 1 }, topics: ['Mucche'], scale: 1 }, [], [])
  M.advance(g, online)
  run(g, 'go')
  return g
}
const clock = Date.now
let now = clock()
Date.now = () => now
try {
  const g = open(),
    a = g.players[0]
  const offer = O.price(base, 1, 1)
  assert(!M.canReact(g, 'a'))
  M.answer(g, 'a', true)
  run(g, 'rules', { ...base, miss: 40 })
  run(g, 'no', 'a')
  assert.equal(a.score, -60)
  assert(M.canReact(g, 'a') && !M.canReact(g, 'b'))
  assert.throws(() => M.answer(g, 'a', true))
  run(g, 'rules', base)
  run(g, 'pause')
  now += 5000
  run(g, 'extra30')
  run(g, 'pause')
  assert.throws(() => M.retry(g, 'a', offer))
  now += 2200
  M.answer(g, 'b', true)
  assert.throws(() => M.retry(g, 'a', offer))
  run(g, 'no', 'b')
  assert.equal(a.score, -60)
  now += 12000
  assert.throws(() => M.retry(g, 'a', offer))
  assert.equal(a.score, -60)
  const next = O.price(base, 0.72, 1)
  M.retry(g, 'a', next)
  assert.throws(() => M.retry(g, 'a', next))
  assert.equal(a.score, -80)
  run(g, 'rules', { ...base, prizes: [900, 600, 300, 150] })
  run(g, 'yes', 'a')
  assert.equal(a.score, 120)
  assert.equal(g.outcome.rows.find((r) => r.id === 'a').delta, 120)
  const h = open()
  M.answer(h, 'a', true)
  run(h, 'no', 'a')
  for (let i = 1; i <= 2; i++) {
    now += 2100
    M.retry(h, 'a', O.price(base, 1, i))
    run(h, 'no', 'a')
  }
  assert.equal(h.players[0].score, -270)
  now += 2200
  assert.throws(() => M.retry(h, 'a', O.price(base, 0.7, 3)))
  run(h, 'rules', { ...base, emoji: false })
  assert(!M.canReact(h, 'a'))
  assert.throws(() => run(h, 'rules', { ...base, retry: -1 }))
  assert.throws(() => run(h, 'skin', 'unknown'))
  const j = open('film')
  M.answer(j, 'a', true)
  run(j, 'no', 'a')
  assert.equal(j.players[0].score, 0)
  assert(!M.canReact(j, 'a'))
  assert.throws(() => M.retry(j, 'a', offer))
  console.log('OK errori, rilanci, pausa, concorrenza, prezzi bloccati, limiti e modalità escluse')
} finally {
  Date.now = clock
}
