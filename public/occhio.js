'use strict'
// Un solo calcolo per le quote mostrate sul telefono e quelle addebitate dal server.
const Occhio = (() => {
  const gallery = [
    '🔎',
    'Foto e immagini',
    25,
    'Chi è o che cos’è? Quando riconosci un volto o un oggetto, prenotati e rispondi a voce!',
  ]
  const themes = {
    natale: ['Natale', 'Speciale Natale', '🎄'],
    mezzanotte: ['Capodanno', 'Notte di festa', '🏆'],
    compleanno: ['Compleanno', 'Buon compleanno!', '🥳'],
    studio: ['Studio TV', 'In studio', '🎤'],
  }
  const defaults = () => ({
    prizes: [300, 200, 100, 50],
    miss: 20,
    retry: 10,
    step: 10,
    limit: 2,
    delay: 2,
    emoji: true,
    photos: false,
  })
  function validate(r) {
    const range = (n, low, high) => Number.isInteger(n) && n >= low && n <= high
    if (
      !Array.isArray(r?.prizes) ||
      r.prizes.length !== 4 ||
      !r.prizes.every((x, i) => range(x, 10, 2000) && (!i || x <= r.prizes[i - 1]))
    )
      throw Error('Scegli 4 premi da 10 a 2000, dal più alto al più basso.')
    if (
      ![r.miss, r.retry, r.step].every((x) => range(x, 0, 100)) ||
      !range(r.limit, 0, 10) ||
      !range(r.delay, 0, 15) ||
      typeof r.emoji !== 'boolean' ||
      typeof r.photos !== 'boolean'
    )
      throw Error('Controlla percentuali, tentativi e secondi.')
    return Object.fromEntries(Object.keys(defaults()).map((k) => [k, r[k]]))
  }
  function active(game) {
    return game.card?.k === 'mystery' || (game.card?.k === 'photo' && (game.photoRules ?? game.rules?.photos))
  }
  function price(r, ratio, errors = 0) {
    const tier = Math.max(0, Math.min(3, Math.floor((1 - ratio) * 4)))
    const prize = r.prizes[tier]
    const fraction = (pct) => (pct === 0 ? 0 : Math.max(1, Math.round((prize * Math.min(100, pct)) / 100)))
    return {
      prize,
      penalty: fraction(r.miss),
      fee: errors ? fraction(r.retry + r.step * (errors - 1)) : 0,
      errors,
    }
  }
  return { themes, defaults, validate, active, price, gallery }
})()
if (typeof module !== 'undefined') module.exports = Occhio
