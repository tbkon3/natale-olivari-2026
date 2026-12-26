'use strict'
const $ = (s) => document.querySelector(s),
  stage = $('#stage')
const role = location.pathname.split('/')[1] || 'phone',
  tv = role === 'tv',
  admin = role === 'admin',
  phone = role === 'phone'
document.body.className = role
document.title = 'Olivari Show! • ' + (tv ? 'TV' : admin ? 'Regia' : 'Gioca')
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
  )
const icon = (x, cls = '') =>
  `<img draggable="false" class="icon ${cls}" src="/i/${x.codePointAt(0).toString(16)}.svg" alt="${x}">`
const faces = Array.from('🐮🐷🐸🦊🐱🐼🐵🐶🐙🐨🐯🐰🐻🦁🦆🐥🐹🐲🦉🐝🦋🦖🦄🐧'),
  hats = ['', '👑', '🎀', '🎩', '🧢']
const colors = ['#ffc82b', '#ff679a', '#58e6c6', '#70caff', '#b99bff', '#ff9761'],
  reactions = ['😂', '👏', '🔥', '❤', '😎', '🐮']
const key =
  phone &&
  (localStorage.muuKey ||
    (localStorage.muuKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
      v.toString(16).padStart(2, '0'),
    ).join('')))
const socket = io({ autoConnect: false })
socket.auth = (cb) => cb(phone ? { key } : admin ? { pin: sessionStorage.muuPin } : { tv: true })
let meta,
  S,
  C,
  me,
  config,
  draft,
  edit = false,
  tab = 'show',
  sound = false,
  lines = [],
  last,
  at = 0,
  noticeTimer,
  editId = '',
  pen = 0,
  width = 8,
  cache = {},
  autoScroll = 0
function notify(x) {
  $('#toast').textContent = x
  $('#toast').className = 'on'
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => ($('#toast').className = ''), 3200)
}
function cmd(op, d, ack) {
  if (!socket.connected) return notify('Attendi la riconnessione')
  socket.emit('cmd', { op, d, stamp: S.stamp }, (ok) => {
    if (ok && ack) ack()
  })
}
function player(id) {
  return S.players.find((x) => x.id === id)
}
const nameOf = (id) => esc(player(id)?.name || 'Concorrente')
const avatar = (p, cls = '') =>
  p
    ? `<span class="avatar ${cls}" style="--av:${colors[p.color]}">${icon(faces[p.face])}${p.hat ? icon(hats[p.hat], 'hat') : ''}</span>`
    : ''
const button = (action, label, cls = '', v = '') =>
  `<button type="button" class="${cls}" data-op="${action}" data-v="${esc(v)}">${label}</button>`
const plus = (n) => (n > 0 ? '+' + n : String(n))
const brand = `<div class="brand">OLIVARI <b>SHOW!</b></div>`
const special = () => Occhio.themes[S.skin][1]
const cow = `<img class="cow" src="/muu.svg" alt="Mimì, la mucca presentatrice">`
const mode = (k) => meta.modes[k]
const mini = () =>
  `<div class="top">${brand}<span class="pill">${admin ? 'Regia' : tv ? '● In diretta' : special()}</span></div>`
const reactionBar = () =>
  `<div class="reactionBar"><div class="reactions">${reactions.map((x, i) => button('react', icon(x), 'glass', i)).join('')}</div><small>Tocca o tieni premuto per la raffica!</small></div>`
let repeatTimer
function stopRepeat() {
  clearTimeout(repeatTimer)
}
function react(index) {
  if (socket.connected && me && S.reactAllowed) socket.emit('cmd', { op: 'react', d: index, stamp: S.stamp })
}
stage.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-op="react"]')
  if (!b || !e.isPrimary || e.button !== 0) return
  stopRepeat()
  b.setPointerCapture(e.pointerId)
  const fire = () => {
    if (!b.isConnected || document.hidden || !socket.connected) return
    react(Number(b.dataset.v))
    repeatTimer = setTimeout(fire, 100)
  }
  repeatTimer = setTimeout(fire, 300)
})
stage.addEventListener('contextmenu', (e) => {
  if (e.target.closest('[data-op="react"]')) e.preventDefault()
})
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
  window.addEventListener(event, stopRepeat)
document.addEventListener('visibilitychange', stopRepeat)
function pop(n = 56) {
  if (S.quiet || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i')
    el.className = 'confetti'
    el.style.cssText = `left:${100 * Math.random()}%;background:${colors[i % 6]};animation-delay:${Math.random() * 0.8}s;--drift:${Math.random() * 40 - 20}vw;animation-duration:${2 + Math.random() * 2}s`
    $('#fx').append(el)
    setTimeout(() => el.remove(), 5100)
  }
}
// Un lettore persistente solo sulla TV, indipendente dai ridisegni della schermata.
const effects = new Set()
const musicLabels = ['Spenta', 'Bassa', 'Media']
let bed = null,
  bedLevel = 1,
  fadeTimer,
  bedTarget = 0,
  bedBlocked = false
if (tv) {
  try {
    const saved = localStorage.getItem('olivariMusic')
    if (['0', '1', '2'].includes(saved)) bedLevel = Number(saved)
  } catch {}
  document.addEventListener('visibilitychange', () => {
    if (S) music()
  })
}
function bedLabel() {
  return '♫ ' + (bedBlocked ? 'Riprova' : musicLabels[bedLevel])
}
function syncBed() {
  if (!tv) return
  const allowed =
    S &&
    sound &&
    socket.connected &&
    !document.hidden &&
    S.skin === 'natale' &&
    bedLevel &&
    C?.k !== 'song' &&
    !S.buzz &&
    !S.paused
  if (!allowed || bedBlocked) {
    clearInterval(fadeTimer)
    bedTarget = 0
    if (bed) {
      bed.volume = 0
      bed.pause()
    }
    return
  }
  if (!bed) {
    bed = new Audio('/natale.mp3')
    bed.loop = true
    bed.volume = 0
  }
  if (bed.paused) {
    bed.play().catch((err) => {
      if (err.name === 'AbortError' || !bedTarget) return
      bedBlocked = true
      syncBed()
      const b = $('[data-op="musicTV"]')
      if (b) b.textContent = bedLabel()
      notify('Musica in pausa. Premi ♫ Riprova sulla TV.')
    })
  }
  const target = [0, 0.18, 0.34][bedLevel] * (effects.size ? 0.12 : 1)
  if (bedTarget === target) return
  bedTarget = target
  clearInterval(fadeTimer)
  if (target < bed.volume && effects.size) bed.volume = target
  const from = bed.volume
  if (from === target) return
  const start = performance.now()
  fadeTimer = setInterval(() => {
    const ratio = Math.min(1, (performance.now() - start) / 1100)
    bed.volume = from + (target - from) * ratio
    if (ratio === 1) clearInterval(fadeTimer)
  }, 50)
}
function stopEffects() {
  for (const fx of effects) fx.pause()
  effects.clear()
}
function sfx(k) {
  if (!tv || !sound || document.hidden || (C?.k === 'song' && S.phase === 'live' && !S.buzz)) return
  const fx = new Audio('/' + k + '.wav')
  const release = () => {
    if (effects.delete(fx)) syncBed()
  }
  fx.onended = fx.onerror = release
  effects.add(fx)
  syncBed()
  fx.play().catch(release)
}
socket.on('sound', sfx)
let reactionTotal = 0
socket.on('reactions', (rows) => {
  if (!tv || !S) return
  const fx = $('#fx')
  for (const { id, index, count, stamp } of rows) {
    if (stamp !== S.stamp) continue
    reactionTotal += count
    let counter = $('#reactionTotal')
    if (!counter) {
      counter = document.createElement('div')
      counter.id = 'reactionTotal'
      fx.append(counter)
    }
    counter.textContent = 'Reazioni · ' + reactionTotal
    if (S.quiet || matchMedia('(prefers-reduced-motion: reduce)').matches) continue
    // Nelle raffiche lunghe mostra più icone e il totale esatto senza saturare la TV.
    const active = fx.getElementsByClassName('reaction')
    const n = Math.min(count, 8)
    for (let i = 0; i < n; i++) {
      if (active.length >= 100) active[0].remove()
      const el = document.createElement('div')
      const label = i === 0 && active.length < 10
      el.className = label ? 'reaction' : 'reaction miniReact'
      el.innerHTML = icon(reactions[index]) + (label ? nameOf(id) : '')
      el.style.left = (Math.random() < 0.5 ? 2 : 72) + Math.random() * 19 + '%'
      el.style.animationDuration = 1.3 + Math.random() * 1.2 + 's'
      fx.append(el)
      setTimeout(() => el.remove(), 2600)
    }
  }
})
socket.on('meta', (m) => {
  meta = m
  if (!config)
    config = {
      plan: { ...Object.values(m.presets)[0] },
      pictures: 'both',
      savedObjects: 5,
      topics: [...m.themes],
      scale: 1,
      auto: true,
      quiet: false,
      mixed: true,
      level: 15,
      progressive: false,
      drawSeconds: null,
    }
})
socket.on('notice', (message) => {
  if (dialog.open && $('.ruleError')) $('.ruleError').textContent = message
  else notify(message)
})
socket.on('disconnect', () => {
  stopRepeat()
  $('#offline').hidden = false
  $('#song').pause()
  stopEffects()
  syncBed()
})
socket.on('connect_error', () => ($('#offline').hidden = false))
socket.on('state', (state) => {
  $('#offline').hidden = true
  last = S
  S = state
  if (admin && S.admin && !config.galleryReady) {
    config.galleryReady = true
    choosePreset(0)
  }
  if (!S.skin) S.skin = 'natale'
  if (!S.rules) S.rules = Occhio.defaults()
  if (S.reactAllowed == null) S.reactAllowed = ['lobby', 'result', 'end'].includes(S.phase)
  document.body.dataset.skin = S.skin
  document.body.classList.toggle('lobby', S.phase === 'lobby')
  if (last?.skin !== S.skin) decorate()
  C = S.card
  me = player(S.me)
  at = performance.now()
  if (last?.i !== S.i) {
    lines = []
    if (C?.k === 'draw') pen = 0
  }
  if (last && S.phase === 'lobby' && last.phase !== 'lobby') {
    edit = false
    tab = 'show'
    cache = {}
  }
  if (S.phase !== 'lobby' && last?.phase === 'lobby') {
    edit = false
    tab = 'show'
  }
  const changed = last?.stamp !== S.stamp || last?.phase !== S.phase
  document.body.classList.toggle('quiet', S.quiet)
  if (changed) {
    stopRepeat()
    reactionTotal = 0
    $('#fx').textContent = ''
    if (S.phase === 'end' || (S.phase === 'result' && S.outcome?.rows.some((x) => x.delta > 0))) {
      if (!admin) pop(S.phase === 'end' ? 160 : 36)
      sfx('win')
    }
    if (S.phase === 'intro') sfx('moo')
    if (
      phone &&
      me &&
      navigator.vibrate &&
      navigator.userActivation?.hasBeenActive &&
      ['bet', 'live', 'watch', 'prepare'].includes(S.phase)
    )
      navigator.vibrate(60)
    if (phone) {
      window.scrollTo(0, 0)
      cache = {}
    }
  }
  if (S.buzz && last?.buzz !== S.buzz) sfx('moo')
  if (admin && S.admin && S.buzz && last?.buzz !== S.buzz) {
    $('#studioSettings').close()
    tab = 'show'
    window.scrollTo(0, 0)
  }
  if (
    !changed &&
    phone &&
    last?.me === S.me &&
    me &&
    (S.phase === 'live' || S.phase === 'bet') &&
    S.paused === last.paused &&
    S.buzz === last.buzz &&
    S.actor === last.actor &&
    S.board === last.board &&
    last.answer === S.answer &&
    last.skin === S.skin &&
    last.reactAllowed === S.reactAllowed &&
    JSON.stringify(last.rules) === JSON.stringify(S.rules) &&
    last.mistake?.count === S.mistake?.count &&
    last.bet === S.bet &&
    last.card?.phrase === C.phrase &&
    last.blocked === S.blocked &&
    last.players.length === S.players.length &&
    last.players.find((x) => x.id === S.me)?.score === me.score
  ) {
    syncClock()
    return
  }
  if (!changed && phone && !me && $('#reg')) {
    if ($('.pill')) $('.pill').textContent = special()
    return
  }
  if (
    !changed &&
    admin &&
    S.admin &&
    last?.admin &&
    tab === 'show' &&
    S.phase === 'lobby' &&
    last.skin === S.skin &&
    JSON.stringify(last.rules) === JSON.stringify(S.rules) &&
    last.url === S.url &&
    JSON.stringify(last.recall) === JSON.stringify(S.recall) &&
    last.media.length === S.media.length &&
    last.custom.length === S.custom.length
  ) {
    if ($('#roster')) $('#roster').innerHTML = roster()
    if ($('.sticky button'))
      $('.sticky button').textContent = 'Inizia lo show · ' + S.players.length + ' in sala'
    return
  }
  if (
    tv &&
    !changed &&
    Scena.enabled(S) &&
    $('#stands') &&
    last.paused === S.paused &&
    last.skin === S.skin &&
    last.quiet === S.quiet &&
    JSON.stringify(last.players) === JSON.stringify(S.players)
  ) {
    if (last.submitted !== S.submitted) {
      $('#stands').innerHTML = Scena.crowd(S)
      $('.foot small').textContent = S.submitted + ' / ' + S.players.length + ' in gioco'
    }
    syncClock()
    return
  }
  render(changed)
  if (tv) window.showReady = true
})
socket.on('line', (l) => {
  lines.push(l)
  stroke(l)
})
socket.on('lines', (a) => {
  lines = a
  paint()
})
socket.connect()
function roster() {
  return `<div class="row wide"><h3>In sala · ${S.players.length}</h3><span>${S.players.filter((x) => x.online).length} online</span></div>${S.players.map((p) => `<div class="row person">${avatar(p)}<strong>${esc(p.name)}</strong>${p.online ? '🟢' : '⚪'}${button('remove', 'Rimuovi', 'little', p.id)}</div>`).join('') || '<p>Apri la TV e fai inquadrare il QR.</p>'}`
}
function lineUp() {
  return S.players.length
    ? `<div class="lineup ${S.players.length > 10 ? 'many' : ''}">${S.players.map((p) => `<div class="guest ${p.online ? '' : 'away'}">${avatar(p)}<b>${esc(p.name)}</b></div>`).join('')}</div>`
    : `<div class="empty">${[3, 1, 7, 2, 6].map((face, i) => avatar({ face, color: i, hat: [0, 1, 4, 0, 2][i] })).join('')}<span>Chi rompe il ghiaccio?</span></div>`
}
function lobbyTV() {
  return `<div class="poster">
 <div class="hero"><div class="burst"></div>${S.skin === 'natale' ? cow : icon(Occhio.themes[S.skin][2], 'hostIcon')}<div class="logo"><span>OLIVARI</span><strong>SHOW!</strong></div><div class="banner">★ IL QUIZZONE DI FAMIGLIA ★</div></div>
 <div class="ticket"><div class="kicker">PRENDI IL CELLULARE</div><h1>Entra in gara!</h1>
 <img class="qr" src="/qr?ip=${encodeURIComponent(S.url)}" alt="QR per i concorrenti">
 <p>Scansiona il QR sul Wi-Fi di casa</p><div class="addr">${esc(S.url.slice(7))}</div></div></div>
 <div class="audience"><div class="titleline"><span></span> CONCORRENTI <b>${S.players.length}</b><span></span></div>${lineUp()}</div>`
}
function profile() {
  if (!draft)
    draft = me
      ? { ...me }
      : JSON.parse(localStorage.muuProfile || 'null') || { name: '', face: 0, color: 0, hat: 1 }
  const options = (key, arr, fn) =>
    arr.map((v, i) => button(key, fn(v), draft[key] === i ? 'chosen' : '', i)).join('')
  return `<form id="reg" class="card center"><h1>${me ? 'Il tuo profilo' : 'Chi gioca?'}</h1>
 <div class="bigavatar">${avatar(draft)}${button('random', 'Sorprendimi!', 'little')}</div>
 <input id="name" autocomplete="given-name" placeholder="Nome o soprannome" maxlength="18" value="${esc(draft.name)}" required aria-label="Nome">
 <div class="chooser faces">${options('face', faces, iconSimple)}</div>
 <div class="chooser">${options('color', colors, (x) => `<span style="background:${x}"></span>`)}</div>
 <div class="chooser">${options('hat', hats, (x) => (x ? icon(x) : '—'))}</div>
 <button class="gold full">${me ? 'Salva profilo' : 'Eccomi!'} →</button>${me ? button('cancel', 'Annulla', 'little') : ''}</form>`
}
function iconSimple(x) {
  return icon(x)
}
function waiting() {
  return `<div class="card center">${avatar(me, 'big')}<h1>Ciao, ${esc(me.name)}!</h1><p>Sei in gara. Tieni d’occhio la TV e l’altra mano sul panettone.</p>${button('edit', 'Modifica profilo', 'small')}</div><h3>In sala · ${S.players.length}</h3>${lineUp()}<p class="center">Manda una reazione alla TV</p>${reactionBar()}`
}
function ranking(end) {
  let sorted = S.players
  let top = sorted.slice(0, 3)
  if (top.length > 1) [top[0], top[1]] = [top[1], top[0]]
  const pos = (p) => sorted.findIndex((x) => x.score === p.score) + 1
  return `<div class="center rank"><h1>${end ? 'Campioni di famiglia!' : 'La classifica'}</h1>
 <div class="podium">${top.map((p) => `<div class="step r${sorted.indexOf(p) + 1}">${avatar(p)}<strong>${esc(p.name)}</strong><div><b>${pos(p)}°</b> ${p.score} pt</div></div>`).join('')}</div>
 <div class="ranklist">${sorted
   .slice(3)
   .map((p) => `<div class="row">${pos(p)}° ${avatar(p)} ${esc(p.name)} <b>${p.score} pt</b></div>`)
   .join('')}</div>
 ${end ? `<div class="badges">${S.awards.map(([title, n]) => `<div>${icon('⭐')} ${title}<br><b>${esc(n)}</b></div>`).join('')}</div>` : ''}</div>`
}
function intro() {
  let [pic, title, , detail] = C.gallery ? Occhio.gallery : mode(C.k)
  if (S.fog && !C.gallery)
    detail = `Prenotati e rispondi a voce! Se sbagli perdi il ${S.rules.miss}% del premio. ${S.rules.limit ? 'Puoi riprovare fino a ' + S.rules.limit + (S.rules.limit === 1 ? ' volta.' : ' volte.') + ' Controlla il costo sul telefono.' : 'Un solo tentativo a testa.'}`
  return `<div class="intro center">${icon(pic, 'bigicon')}<div class="eyebrow">${S.mixed ? 'GIOCHI MISTI · TURNO ' + (S.i + 1) + ' DI ' + S.size : 'MANCHE ' + C.round + ' DI ' + S.rounds}</div><h1>${title}</h1><p>${detail}</p><small>${C.total} ${C.total === 1 ? 'turno' : 'turni'} · ${S.auto ? 'Si parte tra <em class="time"></em> s' : 'Via dalla regia'}</small></div>`
}
function timer() {
  return `<div class="row wide progress">${icon(mode(C.k)[0])}<b>${mode(C.k)[1]}</b><span>${C.j}/${C.total}</span>${S.duration && (S.auto || !['intro', 'result'].includes(S.phase)) ? '<em class="time"></em>' : ''}</div>
 <div class="track"><div></div></div>`
}
function options() {
  return `<div class="answers">${C.options.map((o, i) => button('answer', `<b>${'ABCD'[i]}</b><span>${esc(o)}</span>`, 'choice c' + i + (S.answer === i ? ' marked' : S.answer != null ? ' faded' : ''), i)).join('')}</div>`
}
const pad = () => `<canvas id="pad" width="1000" height="700" aria-label="Lavagna bianca"></canvas>`
function clue() {
  if (C.k === 'film') return `<div class="film">${C.pic}</div>`
  if (C.k === 'wheel') return `<div class="phrase">${esc(C.phrase)}</div>`
  if (C.k === 'song') return '<div class="disc">♫</div>'
  if (C.k === 'photo' || C.k === 'mystery')
    return `<div class="mystery${C.file ? ' familyPhoto' : ''}">${C.file ? `<img src="/file/${C.file}" alt="">` : icon(C.pic)}</div>`
  if (C.k === 'draw') return pad()
  if (S.actor)
    return `<div class="center">${avatar(player(S.actor), 'big')}<h2>In scena · ${nameOf(S.actor)}</h2></div>`
  return ''
}
function decorate() {
  const theme = S.skin
  let ornaments = ''
  const marks = {
    natale: ['❄', '✦', '❅'],
    mezzanotte: ['✧', '✦', '★'],
    compleanno: ['●', '✦', '◆'],
    studio: ['✦', '·', '·'],
  }
  for (let i = 0; i < 32; i++) {
    ornaments += `<i style="--x:${(i * 37) % 101}%;--d:${10 + (i % 6) * 2}s;--lag:${-i * 2.7}s;--sz:${0.65 + (i % 5) * 0.24}em">${marks[theme][i % 3]}</i>`
  }
  if (theme === 'natale') {
    ornaments +=
      '<div class="string">' +
      Array.from(
        { length: 23 },
        (_, i) => `<span style="--i:${i};--h:${Math.round(9 + 20 * Math.sin((i / 22) * Math.PI))}px"></span>`,
      ).join('') +
      '</div>'
    ornaments += [2.6, 6.8, 53, 57, 96]
      .map((x, i) => `<b style="left:${x}%;--top:${[18, 25, 15, 29, 23][i]}vh"></b>`)
      .join('')
  }
  $('#festoni').innerHTML = ornaments
}
function fogAmounts() {
  return `<div class="fogAmounts"><span>Premio <b id="fogPrize"></b></span><span>Errore <b id="fogLoss"></b></span></div>`
}
function fogScreen() {
  const m = S.mistake,
    attempts = m?.count || 0
  const out = attempts > S.rules.limit
  const msg = out
    ? 'Tentativi finiti. Tifa per gli altri!'
    : attempts
      ? 'Puoi riprovare o fare il tifo.'
      : 'Premi e rispondi a voce!'
  return `<div class="fogGame ${attempts ? 'again' : ''}">
    ${C.topic ? '<div class="eyebrow">' + esc(C.topic) + '</div>' : ''}
    ${tv ? '<h1 class="question">' + esc(C.q) + '</h1>' : ''}
    ${clue()}${fogAmounts()}
    ${
      tv
        ? '<p class="buzzhelp">Premi LO SO! e rispondi a voce.</p>'
        : (m
            ? `<div class="mistake">Ops! ${m.penalty ? '−' + m.penalty + ' pt' : 'Nessuna penalità'} · ${attempts} ${attempts === 1 ? 'errore' : 'errori'}</div>`
            : '') +
          (out
            ? ''
            : attempts
              ? button('retry', 'Riprova', 'gold full retryBtn')
              : button('buzz', 'LO SO!', 'gold buzz')) +
          `<small>${msg}</small>` +
          (S.reactAllowed ? reactionBar() : '')
    }
    </div>`
}
function updateFog(t, ratio) {
  const n = S.mistake?.count || 0
  const offer = S.offer || Occhio.price(S.rules, ratio, n)
  const display = (node, str) => {
    if (node && node.textContent !== str) node.textContent = str
  }
  display($('#fogPrize'), '+' + offer.prize + ' pt')
  display($('#fogLoss'), (offer.penalty ? '−' : '') + offer.penalty + ' pt')
  const b = $('.retryBtn')
  if (!b) return
  const wait = Math.max(0, Math.ceil(((S.mistake?.waitUntil || 0) - (S.duration - t)) / 1000))
  const cost = offer.fee ? '−' + offer.fee + ' pt' : 'gratis'
  const locked = wait > 0 || S.paused || !!S.buzz || t <= 0
  b.disabled = locked
  display(
    b,
    S.buzz ? 'Risposta in corso' : wait ? 'Riprova tra ' + wait + ' s · ' + cost : 'Riprovo · ' + cost,
  )
  if (!locked) b.dataset.quote = JSON.stringify(offer)
}
const dialog = $('#studioSettings')
function openSettings(skins) {
  const r = S.rules
  const field = (key, label, max) =>
    `<label>${label}<input type="number" min="0" max="${max}" required inputmode="numeric" name="${key}" value="${r[key]}"></label>`
  const close = button('dismiss', '×', 'little')
  if (skins) {
    dialog.innerHTML = `<div class="row wide"><h2>Tema grafico</h2>${close}</div>
    <p>Cambia la scenografia su TV, telefoni e regia. Le domande restano le stesse.</p>
    <div class="skins">${Object.entries(Occhio.themes)
      .map(([k, [title, , image]]) =>
        button('applySkin', icon(image) + title + (S.skin === k ? ' ✓' : ''), 'scene ' + k, k),
      )
      .join('')}</div>
    <p class="ruleError"></p>`
  } else {
    dialog.innerHTML = `<div class="row wide"><h2>Occhio di falco</h2>${close}</div>
      <p>La prima prenotazione è gratis. Le percentuali si calcolano sul premio quando premi il pulsante.</p>
      <form id="ruleForm">
      <h3>Premi per i quattro quarti di tempo</h3>
      <div class="prizes">${r.prizes.map((n, i) => `<label>${i + 1}°<input required type="number" inputmode="numeric" min="10" max="2000" value="${n}" name="prize${i}"></label>`).join('')}</div>
      <div class="settingsGrid">
      ${field('miss', 'Errore (%)', 100)}
      ${field('retry', 'Primo rilancio (%)', 100)}
      ${field('step', 'Aumento per rilancio (punti %)', 100)}
      ${field('limit', 'Rilanci a testa (0–10)', 10)}
      ${field('delay', 'Attesa (0–15 s)', 15)}
      </div>
      <label class="checkRule"><input type="checkbox" name="emoji" ${r.emoji ? 'checked' : ''}> Emoji a raffica dopo un errore</label>
      <label class="checkRule"><input type="checkbox" name="photos" ${r.photos ? 'checked' : ''}> Anche per le foto di famiglia</label>
      <div class="previewRules"></div><small>Zero disattiva la singola voce. Il costo di un rilancio non supera il premio. I punteggi possono scendere sotto zero.</small>
      <p class="ruleError" role="alert"></p>
      <button class="gold full" type="submit">Applica regole</button>
      ${button('defaults', 'Ripristina valori consigliati', 'small full')}
      <small>Le modifiche valgono dalle prossime prenotazioni. L’opzione foto si applica dalla prossima foto.</small>
      </form>`
    previewRules()
  }
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function readRules() {
  const data = new FormData($('#ruleForm'))
  return Occhio.validate({
    prizes: [0, 1, 2, 3].map((i) => Number(data.get('prize' + i))),
    ...Object.fromEntries(['miss', 'retry', 'step', 'limit', 'delay'].map((k) => [k, Number(data.get(k))])),
    emoji: data.has('emoji'),
    photos: data.has('photos'),
  })
}
function previewRules() {
  try {
    const r = readRules()
    const first = Occhio.price(r, 0.6, 1)
    const second = Occhio.price(r, 0.6, 2)
    $('.previewRules').textContent =
      `Con ${first.prize} pt in palio, un errore costa ${first.penalty} pt. ${!r.limit ? 'Nessun rilancio.' : 'Il primo rilancio costa ' + first.fee + ' pt.'} ${r.limit > 1 ? 'Il secondo costa ' + second.fee + ' pt.' : ''}`
    $('.ruleError').textContent = ''
  } catch (e) {
    $('.ruleError').textContent = e.message
    $('.previewRules').textContent = ''
  }
}
dialog.addEventListener('input', previewRules)
dialog.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-op]')
  if (!b) return
  if (b.dataset.op === 'dismiss') dialog.close()
  if (b.dataset.op === 'applySkin') cmd('skin', b.dataset.v, () => dialog.close())
  if (b.dataset.op === 'defaults') {
    const form = $('#ruleForm')
    for (const [k, v] of Object.entries(Occhio.defaults())) {
      if (k === 'prizes') v.forEach((value, i) => (form.elements['prize' + i].value = value))
      else if (typeof v === 'boolean') form.elements[k].checked = v
      else form.elements[k].value = v
    }
    previewRules()
  }
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  try {
    cmd('rules', readRules(), () => {
      dialog.close()
      notify('Regole aggiornate')
    })
  } catch (err) {
    $('.ruleError').textContent = err.message
  }
})
function topicBanner() {
  if (!C.topic) return ''
  return `<div class="topicBanner"><span>Argomento</span><strong>${esc(C.topic)}</strong></div>`
}
function live() {
  let k = C.k,
    done = S.answer != null,
    actor = phone && me && me.id === S.actor
  if (S.phase === 'bet')
    return `<div class="center wager">${topicBanner()}<h1>Quanto rischi?</h1><p>Risposta errata o tempo scaduto? Perdi la puntata.</p>
 <div class="answers">${[50, 100, 200, 500].map((v, i) => button('answer', v + ' pt', 'choice c' + i + (S.bet === v ? ' marked' : ''), v)).join('')}</div>
 ${S.bet ? `<p class="sent">✓ ${S.bet} punti. Puoi cambiare fino alla chiusura delle puntate.</p>` : '<p>Senza puntata giochi per 50.</p>'}</div>`
  if (S.phase === 'watch')
    return `<h2>Occhi aperti!</h2><div class="memory">${C.pic.map(iconSimple).join('')}</div>`
  if (actor)
    return `${topicBanner()}<div class="secret"><small>SOLO PER TE</small><h2>${esc(C.a)}</h2>${k === 'taboo' ? `Vietato dire <b>${C.ban.map(esc).join(' e ')}</b>` : k === 'mime' ? 'Fallo capire a gesti. Vietato parlare!' : 'Disegna qui sotto, senza scrivere.'}</div>
 ${k === 'draw' ? `${pad()}<div class="pens">${inks.map((x, i) => button('pen', `<span style="background:${x}">${i === 7 ? '⌫' : ''}</span>`, pen === i ? 'chosen' : '', i)).join('')}</div><div class="row wide">${button('width', width === 8 ? 'Tratto fine' : 'Tratto largo', 'small')}${button('undoInk', 'Indietro', 'small')}${button('clear', 'Pulisci', 'small')}</div>` : avatar(me, 'big')}`
  const topic = topicBanner()
  const title = `<h1 class="question">${esc(C.q)}${S.actor && k === 'draw' ? ' di ' + nameOf(S.actor) : ''}</h1>`
  let body = ''
  if (S.fog) return fogScreen()
  if (C.options) body = options()
  else if (k === 'number')
    body = tv
      ? '<p>Scrivi un numero sul telefono. Vince chi si avvicina di più.</p>'
      : `<form id="number"><input aria-label="Numero" type="number" inputmode="numeric" min="0" max="99999999" required placeholder="Il tuo numero" value="${S.answer ?? ''}"><button class="gold full">${done ? 'Aggiorna risposta' : 'Conferma'}</button></form>`
  else if (k === 'vote')
    body = tv
      ? '<p>Voto segreto. Nessuno saprà chi ti ha incastrato.</p>'
      : `<div class="vote">${S.players.map((p) => button('vote', avatar(p) + esc(p.name), 'glass' + (S.answer === p.id ? ' marked' : ''), p.id)).join('')}</div>`
  else
    body = `${clue()}${tv ? '<p class="buzzhelp">Premi LO SO! sul telefono e rispondi a voce.</p>' : S.blocked ? '<p>Hai già tentato. Ora tocca agli altri.</p>' : button('buzz', 'LO SO!', 'gold buzz') + '<p>Premi e aspetta il tuo nome. Poi rispondi a voce!</p>'}`
  const saved =
    k === 'number'
      ? 'Numero salvato · ' + S.answer
      : k === 'vote'
        ? 'Hai votato ' + nameOf(S.answer)
        : 'Risposta ' + 'ABCD'[S.answer] + ' salvata'
  return (
    topic +
    title +
    body +
    (done ? `<p class="sent" role="status">✓ ${saved}. Puoi cambiare fino allo stop.</p>` : '')
  )
}
const banter = [
  'La giuria ha deliberato fra un raviolo e l’altro.',
  'Applausi! Anche con le mani sporche di pandoro.',
  'Il VAR di Melegnano conferma.',
  'A Lodi si parla già di questa impresa.',
  'Nessuna mucca ha consultato Internet.',
  'Ricorsi ammessi solo su carta da panettone.',
  'Silenzio in sala, lo zio sta rifacendo i conti.',
  'Lo scriviamo sul gruppo di famiglia?',
  'Mimì è commossa. O forse è la cipolla.',
  'La nonna lo sapeva già. Dice lei.',
  'Si accettano reclami fino al prossimo brindisi.',
  'Anche il presepe si è girato a guardare.',
]
function result() {
  let o = S.outcome,
    k = C.k
  const mine = o.rows.find((x) => x.id === S.me),
    yes = mine?.delta > 0
  let headline =
    k === 'vote'
      ? 'La famiglia ha deciso!'
      : k === 'final'
        ? 'Verdetto segreto'
        : phone
          ? yes
            ? 'Presa! ' + plus(mine.delta) + ' pt'
            : 'Ci rifacciamo al prossimo giro!'
          : o.rows.some((x) => x.delta > 0)
            ? 'Colpo da maestro!'
            : 'Questa era cattiva…'
  if (S.fog && o.winner)
    headline =
      phone && o.winner === me?.id
        ? 'Indovinato! Saldo ' + plus(mine.delta) + ' pt'
        : nameOf(o.winner) + ' ha indovinato!'
  return `<div class="result center"><div class="eyebrow">${headline}</div>
 ${C.fact ? `<div class="revealBio">${clue()}<div><strong>${esc(C.tag)}</strong><h1>${esc(o.a)}</h1><p>${esc(C.fact)}</p></div></div>`
    : `${['mystery', 'photo'].includes(k) ? clue() : ''}<h1>${esc(o.a)}${o.note ? ' · ' + esc(o.note) : ''}</h1>`}
 ${k === 'final' ? '<p>Il punteggio si scopre sul podio.</p>' : ''}
 ${C.explanation ? explanation() : tv && ['quiz', 'number', 'tf', 'before', 'vintage', 'vote', 'memory', 'film'].includes(k) ? '<p class="banter">' + banter[S.i % banter.length] + '</p>' : ''}
 ${k === 'draw' ? pad() : ''}
 ${o.votes ? `<div class="bars">${o.votes.map(([id, n]) => `<div class="row">${nameOf(id)}<div class="bar" style="width:${(n / o.votes[0][1]) * 55}%"></div>${n}</div>`).join('')}</div>` : ''}
 ${o.counts ? `<div class="counts">${o.counts.map((n, i) => `<span class="${C.options[i] === o.a ? 'right' : ''}">${'ABCD'[i]} · ${n}</span>`).join('')}</div>` : ''}
 ${k !== 'vote' ? `<div class="winners">${o.rows.map((r) => `<div class="chip">${avatar(player(r.id))} ${nameOf(r.id)} ${r.value != null ? ' · ' + r.value : ''} <b>${plus(r.delta)}</b></div>`).join('')}</div>` : ''}
 ${phone ? reactionBar() : ''}</div>`
}
function explanation() {
  return `<div class="quizWhy"><strong>Lo sapevi?</strong><p>${esc(C.explanation.text)}</p><small>${esc(C.explanation.signature)}</small></div>`
}
function prepareDrawing() {
  const artist = player(S.actor)
  if (phone && me?.id === S.actor)
    return `<div class="center prep">${topicBanner()}
    <div class="card"><small>PAROLA SEGRETA · SOLO PER TE</small><h1>${esc(C.a)}</h1>
    <p>Pensa a come disegnarla. Il tempo è fermo.</p><p>Avrai ${S.drawSeconds} secondi da quando premi il pulsante.</p>
    ${button('ready', 'Sono pronto, disegno!', 'gold full')}</div></div>`
  return `<div class="center prep">${avatar(artist, 'big')}<div class="eyebrow">MA CHE HAI DISEGNATO?!</div>
    <h1>${nameOf(S.actor)} si prepara…</h1><p>Il timer parte quando l’artista dà il via.</p><p>Quando appare il disegno, premi <b>LO SO!</b> e rispondi a voce.</p></div>`
}
function game() {
  if (S.phase === 'end' || S.board)
    return ranking(S.phase === 'end') + (phone && S.phase === 'end' ? reactionBar() : '')
  if (S.phase === 'intro') return intro()
  if (S.phase === 'prepare') return prepareDrawing()
  return (
    timer() +
    `<section class="center play">${S.phase === 'result' ? result() : live()}</section>` +
    (tv ? Scena.strip(S) : '') +
    (tv
      ? `<div class="foot">${
          C.k === 'final'
            ? 'Classifica al buio'
            : S.players
                .slice(0, 3)
                .map((p) => `<span>${avatar(p)} ${esc(p.name)} <b>${p.score}</b></span>`)
                .join('')
        }<small>${C.buzzer ? '' : S.submitted + ' / ' + S.players.length + ' in gioco'}</small></div>`
      : '')
  )
}
function screen() {
  const lobby = S.phase === 'lobby' && !S.board
  if (tv)
    return (
      `<div class="tvtools">${lobby ? '<span class="live"><i></i> IN DIRETTA</span><b>' + special().toUpperCase() + '</b>' : brand}<div></div>${button('soundTV', sound ? 'Audio attivo' : 'Attiva audio', 'glass')}${S.skin === 'natale' ? button('musicTV', bedLabel(), 'glass') : ''}${button('fs', 'Schermo intero', 'glass')}</div>` +
      (lobby ? lobbyTV() : game())
    )
  if (!me || edit) return mini() + (S.phase === 'end' ? ranking(true) : profile())
  return (
    `<div class="top">${avatar(me)}<strong>${esc(me.name)}</strong><span>${me.score == null ? 'Finale' : me.score + ' pt'}</span></div>` +
    (lobby ? waiting() : game())
  )
}

function difficultyControls(lobby) {
  const d = lobby ? config : S.difficulty
  if (!lobby && !d?.remaining) return ''
  return `<div class="card difficulty"><h3>Difficoltà delle domande</h3>
    <p>${lobby ? 'Livello di partenza' : (d.current != null ? 'Turno attuale +' + d.current + '% · ' : '') + 'Prossima domanda'} <b>+${d.level}%</b></p>
    <div class="levels">${[0, 15, 30, 45].map((v, i) => button('level', v ? '+' + v + '%' : 'Base', 'small ' + (d.level === v ? 'selected' : ''), v)).join('')}</div>
    ${button('progressive', d.progressive ? '✓ Crescente fino a +45%' : 'Difficoltà fissa · Attiva crescita', 'small full ' + (d.progressive ? 'selected' : ''))}
    <small>${d.progressive ? 'Sale gradualmente sulle domande rimaste. ' : ' '}${lobby ? 'Scala indicativa. Alternative più simili, stime e memoria più impegnative. I tempi restano uguali.' : 'Le domande già aperte restano invariate.'}</small></div>`
}
function drawingControls(lobby) {
  if (!lobby && !S.hasDraw) return ''
  const value = lobby ? (config.drawSeconds ?? Math.round(60 * config.scale)) : S.drawSeconds
  return `<div class="card drawingTime"><div class="row wide"><h3>Tempo di disegno</h3><b>${value} s</b></div>
    <div class="levels">${[30, 60, 90, 120].map((v) => button('drawTime', v + ' s', 'small ' + (v === value ? 'selected' : ''), v)).join('')}</div>
    <form class="row" id="drawingForm"><input type="number" inputmode="numeric" id="drawTime" min="10" max="600" required placeholder="Secondi · 10–600" aria-label="Secondi per disegnare"><button class="small">Applica</button></form>
    <small>${!lobby && C.k === 'draw' && S.phase === 'live' ? 'Durata totale per questo disegno e i prossimi. I secondi trascorsi contano.' : 'Il tempo parte solo quando l’artista è pronto.'}</small></div>`
}
function mixControls(lobby) {
  const mixed = lobby ? config.mixed : S.mixed
  return `<div class="card mix"><h3>Ordine di gioco</h3>
    ${button('mix', mixed ? '✓ Misti · Torna alle manche' : 'Mescola i giochi', 'small full ' + (mixed ? 'selected' : ''))}
    <small>${lobby ? 'Alterna i giochi e lascia il finale in fondo.' : S.queue?.length ? 'In arrivo · ' + S.queue.map((k) => mode(k)[0] + ' ' + mode(k)[1]).join(' · ') : 'Ultimo turno'}</small></div>`
}
function selectPictures(choice) {
  const plan = config.plan
  const available = S.media.filter((x) => x.kind === 'photo').length
  if (!available) return notify('Carica prima una foto in Contenuti.')
  config.pictures = choice
  if (!plan.photo) plan.photo = Math.min(available, 21)
  if (choice === 'photos') {
    if (plan.mystery) config.savedObjects = plan.mystery
    delete plan.mystery
  } else plan.mystery ||= config.savedObjects
}
function choosePreset(index) {
  const plan = (config.plan = { ...Object.values(meta.presets)[index] })
  const preset = Object.keys(meta.presets)[index]
  config.autoSpecials = preset === 'Natale Olivari'
  config.specials = config.autoSpecials || preset === 'Miti alla prova' ? meta.specials.map((group) => group.topic)
    : preset === 'Curiosità di Natale' ? ['Natale e tradizioni'] : []
  if (!config.topics.length) config.topics = [...meta.themes]
  config.groups = meta.groups.map((g) => g.id)
  config.pictures = 'both'
  const count = S.media.filter((x) => x.kind === 'photo').length
  config.savedObjects = plan.mystery || 3
  if (preset === 'Famosi e animali') {
    config.groups = config.groups.filter((id) => id !== 'icons')
    return
  }
  if (plan.photo && !plan.mystery) config.pictures = 'photos'
  if (!count) {
    if (plan.mystery) delete plan.photo
    return
  }
  if (plan.photo) plan.photo = plan.mystery ? Math.min(21, count) : count
  else if (plan.mystery) {
    // Per le scalette brevi, ripartisci i turni esistenti tra le due fonti.
    const n = plan.mystery
    plan.photo = Math.min(count, config.pictures === 'photos' ? n : Math.ceil(n / 2))
    plan.mystery = Math.max(1, n - plan.photo)
    config.plan = Object.fromEntries(
      Object.entries(plan)
        .filter(([k]) => k !== 'photo')
        .flatMap((pair) => (pair[0] === 'mystery' ? [['photo', plan.photo], pair] : [pair])),
    )
  }
  if (plan.photo || plan.mystery) selectPictures(config.pictures)
}
const gameDescriptions = {
  quiz: 'Scegli la risposta sul telefono. Se indovini, la velocità ti dà punti extra.',
  photo: 'Riconosci il familiare nella foto? Prenotati e di’ il nome a voce.',
  mystery: 'L’immagine si mette a fuoco poco alla volta. Prima indovini, più punti fai.',
  draw: 'Un giocatore disegna sul telefono. Gli altri guardano la TV e provano a indovinare.',
  number: 'Scrivi la tua stima. Vincono le tre risposte più vicine al numero esatto.',
  vote: 'Vota in segreto un giocatore. Fai punti se scegli uno dei più votati.',
  final: 'Scommetti prima di rispondere. Se sbagli o scade il tempo, perdi i punti puntati.',
  tf: 'Leggi la risposta proposta e decidi se è vera o falsa.',
  mime: 'Un giocatore mima la parola senza parlare. Gli altri si prenotano per indovinarla.',
  taboo: 'Fai indovinare una parola senza dire né la soluzione né le due parole vietate.',
  film: 'Decifra gli emoji, prenotati e di’ il titolo del film.',
  memory: 'Osserva le nove immagini sulla TV. Poi ricorda quale occupava la casella indicata.',
  before: 'Confronta gli eventi e scegli quello accaduto prima.',
  proverb: 'Prenotati e completa a voce il proverbio che vedi sulla TV.',
  vintage: 'Rispondi sul telefono a quiz su oggetti e abitudini di una volta.',
  wheel: 'Le lettere appaiono una alla volta. Prenotati quando sai leggere la frase intera.',
  song: 'Ascolta il brano e indovina il titolo. Prenotati per rispondere a voce.',
}

function planRow(k, title, info, { up = false, combined = false, summary = false } = {}) {
  const { plan } = config
  const count = summary ? (plan.photo || 0) + (plan.mystery || 0) : plan[k] || 0
  const description = combined
    ? 'Foto di famiglia e immagini si alternano. Prenotati e rispondi a voce.'
    : gameDescriptions[k] || mode(k)[3]
  return `<div class="row planRow${count ? '' : ' off'}">
    ${icon(mode(k)[0])}
    <strong class="planTitle">${esc(title)}</strong>
    <small class="planInfo">${esc(info)}</small>
    <span class="planDescription">${esc(description)}</span>
    <div class="planActions" role="group" aria-label="${esc(title)}">
      ${up ? button('up', '↑', 'little', k) : ''}
      ${summary ? '' : button('less', '−', 'little', k)}
      <b>${count}</b>
      ${summary ? '' : button('more', '+', 'little', k)}
    </div>
  </div>`
}
function pictureControls() {
  const { plan, pictures } = config
  const count = S.media.filter((x) => x.kind === 'photo').length
  const both = pictures === 'both'
  const available = meta.groups.filter((g) => config.groups.includes(g.id)).reduce((n, g) => n + g.count, 0)
  const choice = (v, label) =>
    `<button type="button" class="small ${pictures === v ? 'selected' : ''}" data-op="pictures" data-v="${v}" aria-pressed="${pictures === v}">${pictures === v ? '✓ ' : ''}${label}</button>`
  const quantity = (k, label, n) => planRow(k, label, n + ' disponibili')
  return `<section class="picturePicker"><h3>Immagini da indovinare</h3>
    <div class="pictureChoices">${choice('both', 'Foto + immagini')}${choice('photos', 'Solo foto')}</div>
    <div class="modeList">${quantity('photo', 'Foto di famiglia', count)}${both ? quantity('mystery', 'Occhio di falco', available) : ''}</div>
    ${both ? `<div class="row wrap sources">${meta.groups.map(({id, label, count}) =>
      button('group', (config.groups.includes(id) ? '✓ ' : '') + esc(label) + ' · ' + count, 'small ' + (config.groups.includes(id) ? 'selected' : ''), id)).join('')}</div>
      <small>${plan.mystery > available ? 'Le immagini si ripeteranno dopo il primo giro.' : 'Le categorie si alternano tra le immagini disponibili. Alla soluzione scopri una curiosità.'}</small>` : ''}
    <small>${(plan.photo || 0) + (plan.mystery || 0)} turni · Ordine casuale a ogni partita.${!count ? ' Carica le foto in Contenuti.' : plan.photo > count ? ' Le foto si ripeteranno dopo il primo giro.' : ''}</small></section>`
}
function specialCount() {
  return meta.specials.reduce((n, group) => {
    if (!config.specials.includes(group.topic)) return n
    const ready = config.autoSpecials ? S.recall?.topics.find(([t]) => t === group.topic)?.[1].ready : undefined
    return n + (ready ?? group.count)
  }, 0)
}
function settings() {
  const { plan, topics, scale, auto, quiet } = config
  const durationFor = (k) =>
    k === 'draw' && config.drawSeconds != null ? config.drawSeconds : Math.round(mode(k)[2] * scale)
  let seconds = Object.keys(plan).reduce(
    (s, k) =>
      s + 12 + plan[k] * (10 + durationFor(k) + scale * (k === 'memory' ? 9 : k === 'final' ? 15 : 0)),
    0,
  )
  if (plan.photo && plan.mystery) seconds -= 12
  const eligible = (plan.quiz || 0) + (plan.tf || 0) + (plan.final || 0)
  const selectedCount = Math.min(specialCount(), eligible)
  seconds += 8 * selectedCount
  let list = [...Object.keys(plan), ...Object.keys(meta.modes).filter((k) => !plan[k])].filter(
    (k) => (k !== 'photo' && k !== 'mystery') || (!!plan[k] && (k === 'photo' || !plan.photo)),
  )
  return `<div class="grid"><div>
 <div class="card"><div class="row wide"><h2>La scaletta</h2><strong>~ ${Math.round(seconds / 60)} min</strong></div>
 <p><strong>${Object.values(plan).reduce((n, count) => n + count, 0)} turni · ${selectedCount} con spiegazione</strong><br>Stima senza pause, prenotazioni e preparazione dell’artista.</p>
 <div class="row wrap">${Object.keys(meta.presets)
   .map((x, i) => button('preset', x, 'small', i))
   .join('')}</div>
 ${pictureControls()}
 <div class="modeList">${list.map((k, i) => {
   const summary = k === 'photo' || k === 'mystery'
   const combined = summary && plan.photo && plan.mystery
   const needsFile = k === 'song' && !S.media.some((x) => x.kind === k)
   const info = durationFor(k) + ' s' + (summary ? ' · Quantità qui sopra' : needsFile ? ' · Carica un MP3 in Contenuti' : '')
   return planRow(k, combined ? 'Foto e immagini' : mode(k)[1], info, { up: i > 0 && plan[k], combined, summary })
 }).join('')}</div>
 </div></div><div>
 ${difficultyControls(true)}${mixControls(true)}${drawingControls(true)}
 <div class="card"><h2>Di cosa parliamo?</h2><p>Temi per quiz, disegni, stime, mimo, parole vietate, vero o falso e finale.</p>
 <h3>Curiosità e miti</h3>
 ${config.autoSpecials ? '<p>La memoria sceglie le curiosità disponibili. Quelle già escluse lasciano posto ai quiz ordinari.</p>' + button('allSpecials', 'Includi anche quelle già viste', 'small') : ''}
 <div class="row wrap">${meta.specials.map(({topic, count}) => button('special', (config.specials.includes(topic) ? '✓ ' : '') + esc(topic) + ' · ' + count, 'small ' + (config.specials.includes(topic) ? 'selected' : ''), topic)).join('')}</div>
 <p>${specialCount() ? selectedCount + ' domande con spiegazione su ' + eligible + ' turni tra quiz, vero o falso e finale. ' + (eligible < specialCount() ? 'Aumenta i turni per giocarle tutte.' : 'I turni rimanenti usano i temi qui sotto.') : config.specials.length ? 'Tutte le curiosità selezionate sono già in memoria.' : 'Scegli una categoria per inserire domande con spiegazione nella partita.'}</p>
 <p>20 quiz per tema. Per una <strong>Sfida a tema</strong> su un solo argomento, premi Nessuno e poi scegli il tuo preferito.</p>
 <div class="row wrap">${meta.themes.map((t) => button('theme', (topics.includes(t) ? '✓ ' : '') + esc(t), 'small ' + (topics.includes(t) ? 'selected' : ''), t)).join('')}</div>
 <div class="row">${button('all', 'Tutti', 'little')}${button('none', 'Nessuno', 'little')}</div></div>
 <div class="card"><h2>Il ritmo</h2><div class="row wrap">${[0.75, 1, 1.35, 1.7].map((v, i) => button('speed', ['Sprint', 'Normale', 'Relax', 'Con calma'][i], 'small ' + (scale === v ? 'selected' : ''), v)).join('')}</div>
 ${button('automatic', auto ? '✓ Avanzamento automatico' : 'Avanzamento manuale', 'small full ' + (auto ? 'selected' : ''))}
 ${button('quiet', quiet ? '✓ Meno movimento' : 'Animazioni complete', 'small full')}
 <p>In manuale dai il via e passi al turno successivo. Il timer delle risposte resta attivo.</p></div>
 <div class="card" id="roster">${roster()}</div>
 <div class="card"><h3>TV e rete di casa</h3><a href="/tv" target="_blank" rel="noopener">Apri la TV ↗</a><p>Browser TV datato? <a href="/tv-base" target="_blank" rel="noopener">TV leggera ↗</a><br>${esc(S.url)}/tv-base</p><p>Regia sul telefono · inquadra qui, poi digita il PIN del PC.</p>
 <img class="qr adminqr" src="/qr?admin=1&ip=${encodeURIComponent(S.url)}" alt="QR regia"><select id="ip">${S.urls.map((x) => `<option ${x === S.url ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><p>Cambia indirizzo solo se il QR mostra la rete sbagliata.</p></div>
 </div></div><div class="sticky">${button('start', 'Inizia lo show · ' + S.players.length + ' in sala', 'gold full')}</div>`
}
function scorePanel() {
  return `<div class="card"><h2>Assegna punti</h2><div class="row"><input id="amount" type="number" value="50" min="1" max="10000" aria-label="Punti">${button('undo', 'Annulla ultimo accredito o addebito', 'small')}</div>
 ${S.players.map((p) => `<div class="row person">${avatar(p)}<div class="grow">${esc(p.name)} ${p.online ? '' : ' · offline'}<small>${p.score} pt</small></div>${button('minus', '−', 'small', p.id)}${button('plus', '+', 'small selected', p.id)}${['lobby', 'result'].includes(S.phase) ? button('remove', '×', 'little', p.id) : ''}</div>`).join('')}
 <h3>Ultimi movimenti</h3>${S.log.map((x) => `<div class="row wide ${x.cancelled ? 'cancelled' : ''}">${nameOf(x.id)} · ${esc(x.reason)}<b>${plus(x.delta)}</b></div>`).join('')}</div>`
}
function controls() {
  let p = S.phase
  if (p === 'end')
    return `<div class="card">${ranking(true)}${button('again', 'Rivincita con gli stessi giocatori', 'gold full')}${button('reset', 'Nuova sala', 'small full')}</div>`
  if (p === 'lobby') return settings()
  const playLabels = {
    intro: C.k === 'draw' ? 'Mostra la parola all’artista' : 'Via!',
    watch: 'Mostra domanda',
    bet: 'Chiudi puntate',
    live: 'Svela la risposta',
    result: S.next ? 'Avanti →' : 'Al podio!',
  }
  return `<div class="grid"><div><div class="card">${timer()}
 <small>${S.i + 1} di ${S.size} ${S.actor ? '· In scena ' + nameOf(S.actor) : ''}</small>
 ${topicBanner()}
 <h2>${esc(C.q)}</h2>
 ${C.k !== 'vote' ? `<div class="solution">Soluzione · ${esc(C.a)} ${C.ban && C.k === 'taboo' ? ' / Evita ' + C.ban.map(esc).join(', ') : ''}</div>` : ''}
 ${C.fact ? '<p>' + esc(C.fact) + '</p>' : ''}
 ${C.explanation ? explanation() : ''}
 ${p === 'live' && C.k === 'draw' && !S.buzz ? pad() + '<p>Chi indovina preme LO SO! e risponde a voce. Qui compariranno i pulsanti per assegnare i punti.</p>' : ''}
 ${p === 'live' && S.fog ? fogAmounts() : ''}
 ${S.offer?.fee ? '<p>Nuovo tentativo già addebitato · −' + S.offer.fee + ' pt</p>' : ''}
 ${!C.buzzer ? `<p>${S.submitted} su ${S.players.length} hanno risposto</p>` : ''}
 ${
   S.buzz
     ? `<div class="center"><h2>${nameOf(S.buzz)} risponde a voce!</h2>${C.k === 'draw' ? '<p>Se indovina, premi Giusto! per dare 200 punti a ' + nameOf(S.buzz) + ' e 100 a ' + nameOf(S.actor) + '.</p>' : ''}<div class="row">${button('yes', 'Giusto!', 'gold full', S.buzz)}${button('no', 'Sbagliato', 'pink full', S.buzz)}</div>${C.k === 'draw' ? pad() : ''}</div>`
     : S.board
       ? button('board', 'Chiudi classifica', 'gold full')
       : p === 'prepare'
         ? `<div class="solution">${nameOf(S.actor)} si prepara. Il timer è fermo. Solo l’artista può dare il via dal telefono.</div>`
         : button('go', playLabels[p], 'gold full')
 }
 ${S.duration && (S.auto || !['intro', 'result'].includes(p)) ? `<div class="row timeTools">${!S.board && !S.buzz ? button('pause', S.paused ? '▶ Riprendi' : 'Ⅱ Pausa', 'small full') : ''}${button('extra', '+10 s', 'small full')}${button('extra30', 'Posponi di 30 s', 'small full')}</div>` : ''}
 ${S.board ? '<p>Chiudi la classifica e premi Riprendi per riattivare il timer.</p>' : ''}</div>
 ${C.k === 'draw' ? drawingControls(false) : ''}
 ${difficultyControls(false)}
 ${S.queue?.length ? mixControls(false) : ''}
 <div class="card"><h3>Comandi rapidi</h3><div class="row wrap">
 ${button('auto', S.auto ? '✓ Automatico' : 'Manuale', 'small')}${!S.buzz && !S.board && p !== 'prepare' ? button('board', 'Classifica', 'small') : ''}
 ${S.actor && !S.buzz && ['live', 'intro', 'prepare'].includes(p) ? button('change', 'Cambia artista', 'small') : ''}
 ${button('sound', '🐮 Muggito', 'small', 'moo')}${button('sound', '👏 Applausi', 'small', 'win')}
 ${button('skip', 'Salta turno', 'small')}${button('nextMode', S.mixed ? 'Salta questo gioco' : 'Salta manche', 'small')}${button('finish', 'Vai al podio', 'small')}${button('reset', 'Azzera sala', 'small')}</div></div>${C.k !== 'draw' ? drawingControls(false) : ''}</div><div>${scorePanel()}</div></div>`
}
function extras() {
  let current = S.custom.find((x) => x.id === editId)
  return `<div class="grid"><div class="card"><h2>Quiz di casa</h2>
 <p>Le tue domande si mescolano a quelle del tema scelto nella prossima partita.</p>
 <form id="custom"><select id="topic">${meta.themes.map((t) => `<option ${current?.topic === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
 ${['Domanda', 'Risposta esatta', 'Alternativa 1', 'Alternativa 2', 'Alternativa 3'].map((x, i) => `<input id="custom${i}" value="${esc(current?.row[i])}" placeholder="${x}" required maxlength="${i ? 55 : 150}">`).join('')}
 <button class="gold full">Salva domanda</button></form>
 ${S.custom.map((x) => `<div class="row person"><div class="grow">${esc(x.row[0])}</div>${button('editQ', 'Modifica', 'little', x.id)}${button('delete', '×', 'little', x.id)}</div>`).join('')}</div>
 <div class="card"><h2>Foto e musica</h2><p>Usa una foto per “Chi è di famiglia?” o un tuo MP3 per “La so, la so!”. Aggiungi la manche alla scaletta.</p>
 <form id="upload"><input type="file" id="file" accept="image/*,audio/mpeg,.mp3" required><input id="caption" placeholder="Soluzione (nome o titolo)" maxlength="50" required><button class="gold full">Carica sul PC</button></form>
 <p>Le foto vengono ridotte. MP3 fino a 8 MB. I file restano nel database del gioco.</p>
 ${S.media.map((x) => `<div class="row person">${icon(mode(x.kind)[0])}<div class="grow">${esc(x.a)}</div>${button('delete', 'Elimina', 'little', x.id)}</div>`).join('')}</div></div>`
}
const recallLabels = { fresh: 'Sempre nuove', recent: 'Evita le ultime partite', free: 'Casuale libero' }
function recallTitle(m) {
  return m.mode === 'recent' ? (m.last === 1 ? 'Evita l’ultima partita' : 'Evita le ultime ' + m.last + ' partite') : recallLabels[m.mode]
}
function recallPanel() {
  const m = S.recall
  const idle = ['lobby', 'end'].includes(S.phase)
  const choices = {
    fresh: 'Prima tutto ciò che non è mai uscito, poi ciò che manca da più tempo.',
    recent: 'Escludi i contenuti delle ultime partite. Quelli più vecchi tornano in gioco.',
    free: 'Sorteggia senza vincoli tra partite. La memoria continua ad aggiornarsi.',
  }
  const stats = (rows) => `<div class="recallRows">
    <div><small>Contenuti</small><small>Inediti</small><small>Disponibili</small></div>
    ${rows.map(([label, c]) => `<div><span>${esc(label)}<i><b style="width:${100 * c.fresh / (c.total || 1)}%"></b></i></span>
      <strong>${c.fresh} / ${c.total}</strong><strong>${c.ready}</strong></div>`).join('')}</div>`
  return `<div class="grid recallPanel"><div>
    <div class="card"><h2>Memoria delle partite</h2>
    <p>${idle ? 'Le scelte si salvano subito, anche per le rivincite.' : 'Le modifiche valgono dalla prossima partita.'}</p>
    ${Object.entries(choices).map(([id, hint]) =>
      `<button type="button" class="recallChoice small full ${id === m.mode ? 'selected' : ''}" aria-pressed="${id === m.mode}" data-op="recallMode" data-v="${id}"><b>${id === m.mode ? '✓ ' : ''}${recallLabels[id]}</b><span>${hint}</span></button>
       ${id === 'recent' && m.mode === id ? `<label class="recallLast">Quante partite evitare?
       <select id="recallLast">${Array.from({ length: 100 }, (_, i) => `<option value="${i+1}" ${i+1 === m.last ? 'selected' : ''}>${i+1}</option>`).join('')}</select></label>` : ''}`).join('')}
    ${m.mode === 'free' ? '' : `<h3>Se non bastano</h3>
      <div class="row wrap">${button('recallConfirm','Recupera in automatico','small ' + (!m.confirm ? 'selected' : ''),'0')}
      ${button('recallConfirm','Chiedi prima','small ' + (m.confirm ? 'selected' : ''),'1')}</div>
      <p>${m.confirm ? 'Prima del via vedrai quanti turni richiedono un recupero. Potrai tornare alla scaletta.' : 'Se un tema o una categoria si esaurisce, il gioco recupera i contenuti meno recenti.'}</p>`}
    </div>
    <div class="card"><h3>Riparti da zero</h3>
    <p>Rendi di nuovo inediti tutti i contenuti. Punti, foto, preferenze e albo d’oro restano al loro posto.</p>
    ${idle ? button('clearRecall','Azzera memoria','small full') : '<strong>Puoi azzerare la memoria tra due partite.</strong>'}</div>
    </div><div><div class="card"><h2>Quanto resta da giocare?</h2>
    <strong>${m.games === 1 ? '1 partita in memoria' : m.games + ' partite in memoria'}</strong>
    <p>Gli inediti sono i contenuti mai mostrati dall’ultimo azzeramento. I disponibili includono tutto ciò che puoi usare senza recuperi con la modalità scelta.</p>
    ${stats(m.summary)}
    <p>Contiamo solo i turni mostrati, anche senza risposte. Le griglie di memoria sono sempre casuali.</p>
    </div><div class="card"><h3>Quiz per tema</h3>${stats(m.topics)}<h3>Immagini per categoria</h3>${stats(m.pictures)}</div></div></div>`
}
function setRecall(update) {
  const { mode, last, confirm } = S.recall
  cmd('recall', { mode, last, confirm, ...update })
}
stage.addEventListener('change', (e) => {
  if (e.target.id === 'recallLast') setRecall({ last: Number(e.target.value) })
})
socket.on('repeatNeeded', (count) => {
  if (!admin || !S.admin || S.phase !== 'lobby') return
  const text = count === 1 ? 'Per questa scaletta serve 1 contenuto già visto.' : 'Per questa scaletta servono ' + count + ' recuperi.'
  if (confirm(text + ' Vuoi procedere? Con Annulla puoi modificare la scaletta.'))
    cmd('start', { ...config, allowRepeat: true })
})
function studio() {
  if (!S.admin)
    return `${mini()}<div class="login center">${cow}<form class="card" id="login"><h1>La regia</h1><p>Digita il PIN di 6 cifre che vedi nella finestra di avvio sul PC.</p><input type="password" id="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="PIN regia" required><button class="gold full">Entra →</button></form><a href="/tv" target="_blank" rel="noopener">Apri la TV ↗</a></div>`
  return `<div class="top">${brand}<a href="/tv" target="_blank" rel="noopener">Apri TV ↗</a></div>
 <div class="studioTools">${button('skinMenu', icon(Occhio.themes[S.skin][2]) + ' Tema · ' + Occhio.themes[S.skin][0], 'glass')}${button('costMenu', icon('🔎') + ' Errori e rilanci', 'glass')}${S.recall ? button('tab','Memoria delle partite <span>· ' + recallTitle(S.recall) + '</span>', 'glass recallLink' + (tab === 'recall' ? ' selected' : ''), 'recall') : ''}</div>
 <nav>${[
   ['show', 'Regia'],
   ['scores', 'Punti'],
   ['extras', 'Contenuti'],
   ['history', 'Albo d’oro'],
 ]
   .map(([v, l]) => button('tab', l, tab === v ? 'selected' : '', v))
   .join('')}</nav>
 ${tab === 'recall' && S.recall ? recallPanel() : tab === 'show' ? controls() : tab === 'scores' ? scorePanel() : tab === 'extras' ? extras() : `<div class="card"><h2>Ultime partite</h2>${S.history.map((h) => `<h3>${esc(h.day)}</h3>${h.result.map((p) => `<div class="row person">${avatar(p)} ${esc(p.name)} <b>${p.score} pt</b></div>`).join('')}`).join('') || 'Qui finiranno le imprese di famiglia.'}</div>`}`
}
function render(changed = false) {
  const active = document.activeElement?.id,
    oldY = window.scrollY
  for (const x of stage.querySelectorAll('input[id],select#topic'))
    if (x.type !== 'file' && x.id !== 'name') cache[x.id] = x.value
  if (
    admin &&
    tab === 'extras' &&
    $('#upload') &&
    S.media.length === last?.media?.length &&
    S.custom.length === last?.custom?.length &&
    S.admin
  )
    return
  if (tv) document.body.classList.toggle('skitOn', Scena.enabled(S))
  stage.innerHTML = admin ? studio() : screen()
  if (tv) fitShow()
  if (!admin && (tv || me) && C && !S.board && (S.buzz || S.paused)) {
    stage.insertAdjacentHTML(
      'beforeend',
      `<div class="overlay"><div class="card center">${S.buzz ? avatar(player(S.buzz), 'big') : S.skin === 'natale' ? cow : icon(Occhio.themes[S.skin][2], 'bigicon')}<h1>${S.buzz ? (S.buzz === S.me ? 'Tocca a te!' : nameOf(S.buzz) + ' risponde!') : 'Pausa merenda'}</h1><p>${S.buzz ? 'Risposta a voce, orecchie aperte.' : 'Il tempo si è fermato.'}</p>${S.buzz === S.me && S.offer?.fee ? '<p>Rilancio · −' + S.offer.fee + ' pt</p>' : ''}${S.fog && S.reactAllowed && S.buzz && S.buzz !== S.me ? reactionBar() : ''}</div></div>`,
    )
  }
  for (const x of stage.querySelectorAll('input[id],select#topic'))
    if (cache[x.id] != null && x.type !== 'file' && x.id !== 'name') x.value = cache[x.id]
  if (!changed && active && document.getElementById(active))
    document.getElementById(active).focus({ preventScroll: true })
  if (!changed && admin) window.scrollTo(0, oldY)
  if (changed && !S.quiet)
    stage.querySelector('.play,.intro,.rank')?.animate(
      [
        { opacity: 0, transform: 'translateY(16px) scale(.96)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 350 },
    )
  if ($('#pad')) {
    $('#pad').addEventListener('contextrestored', paint)
    paint()
    if (phone && me?.id === S.actor && S.phase === 'live') drawing()
  }
  autoScroll = 0
  syncClock()
  music()
}
function music() {
  if (!tv) return
  const a = $('#song')
  if (!sound || document.hidden || !socket.connected) stopEffects()
  if (
    sound &&
    socket.connected &&
    !document.hidden &&
    C?.k === 'song' &&
    S.phase === 'live' &&
    !S.buzz &&
    !S.paused
  ) {
    syncBed()
    stopEffects()
    if (a.dataset.file !== C.file || a.dataset.turn !== S.stamp) {
      a.src = '/file/' + C.file
      a.dataset.file = C.file
      a.dataset.turn = S.stamp
    }
    if (a.paused) a.play().catch(() => notify('Tocca Attiva audio per ascoltare il brano'))
  } else {
    a.pause()
    syncBed()
  }
}
function fitShow() {
  document.body.classList.remove('compactShow', 'textOnly')
  if (!$('#stands')) return
  if (stage.scrollHeight > stage.clientHeight + 1) document.body.classList.add('compactShow')
  if (stage.scrollHeight > stage.clientHeight + 1) document.body.classList.add('textOnly')
}
if (tv) {
  window.addEventListener('resize', fitShow)
  if (document.fonts) document.fonts.ready.then(fitShow)
}
function syncClock() {
  if (!S) return
  const frozen = S.paused || S.buzz || (!S.auto && ['intro', 'result'].includes(S.phase))
  let t = frozen ? S.left : Math.max(0, S.left - (performance.now() - at)),
    ratio = S.duration ? t / S.duration : 0
  if (tv) {
    document.body.classList.toggle('rush', S.phase === 'live' && t <= 5000)
    const joke = $('#joke')
    if (joke) {
      const line = Scena.line(S, t)
      if (joke.textContent !== line) joke.textContent = line
    }
  }
  for (let el of document.querySelectorAll('.time'))
    el.textContent = frozen && !S.paused && !S.buzz ? '' : Math.ceil(t / 1000)
  let bar = $('.track div')
  if (bar) {
    bar.style.transform = 'scaleX(' + ratio + ')'
    bar.style.background = ratio < 0.25 ? '#ff648b' : ''
  }
  let pic = $('.mystery img')
  if (S.fog && S.phase === 'live') updateFog(t, ratio)
  if (pic && S.phase === 'live') pic.style.filter = 'blur(' + Math.pow(ratio, 1.75) * 42 + 'px)'
}
setInterval(syncClock, 90)
setInterval(() => {
  if (!tv || !S) return
  for (let a of document.querySelectorAll('.lineup,.ranklist,.winners,.bars,.badges'))
    if (a.scrollHeight > a.clientHeight + 3) {
      autoScroll++
      if (autoScroll > 45) {
        a.scrollTop += 1
        if (a.scrollTop + a.clientHeight >= a.scrollHeight - 2) {
          a.scrollTop = 0
          autoScroll = 0
        }
      }
    }
}, 50)
const paper = '#ffffff'
const inks = ['#23133d', '#ed285d', '#0078e9', '#04af7b', '#f79400', '#8c44e2', '#84432c', paper]
function stroke(l) {
  let ctx = $('#pad')?.getContext('2d')
  if (!ctx) return
  ctx.beginPath()
  ctx.strokeStyle = inks[l[4]]
  ctx.lineWidth = l[5]
  ctx.lineCap = 'round'
  ctx.moveTo(l[0], l[1])
  ctx.lineTo(l[2] + 0.01, l[3])
  ctx.stroke()
}
function paint() {
  const cv = $('#pad')
  if (!cv) return
  // Lo sfondo deve essere nei pixel del disegno anche se il browser scurisce il CSS.
  const ctx = cv.getContext('2d', { alpha: false })
  if (!ctx) return
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, cv.width, cv.height)
  lines.forEach(stroke)
}
function drawing() {
  const cv = $('#pad')
  let prev = null,
    id
  const mark = (e) => {
    if (!prev || !socket.connected || S.paused || S.buzz) return
    const r = cv.getBoundingClientRect(),
      to = [
        Math.max(0, Math.round(((e.clientX - r.left) * 1000) / r.width)),
        Math.max(0, Math.round(((e.clientY - r.top) * 700) / r.height)),
      ]
    const l = [...(prev.length ? prev : to), ...to, pen, pen === 7 ? 36 : width, id]
    prev = to
    stroke(l)
    lines.push(l)
    socket.emit('ink', l)
  }
  cv.onpointerdown = (e) => {
    if (!e.isPrimary) return
    cv.setPointerCapture(e.pointerId)
    id = Math.floor(Math.random() * 1000000)
    prev = []
    mark(e)
  }
  cv.onpointermove = (e) => {
    if (e.isPrimary) mark(e)
  }
  cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = () => (prev = null)
}

stage.addEventListener('change', (e) => {
  if (e.target.id === 'ip') cmd('url', e.target.value)
})
stage.addEventListener('input', (e) => {
  if (e.target.id === 'name') draft.name = e.target.value
})
stage.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target
  if (form.id === 'drawingForm') return updateDrawingTime(Number($('#drawTime').value))
  if (form.id === 'reg') {
    draft.name = $('#name').value.trim()
    cmd('join', draft, () => {
      edit = false
      localStorage.muuProfile = JSON.stringify(draft)
      draft = null
      render()
    })
  }
  if (form.id === 'login') {
    const pin = $('#pin').value
    cmd('login', pin, () => {
      sessionStorage.muuPin = pin
      cache = {}
    })
  }
  if (form.id === 'number') cmd('answer', Number(form.querySelector('input').value))
  if (form.id === 'custom') {
    const row = Array.from({ length: 5 }, (_, i) => $('#custom' + i).value)
    cmd('custom', { row, topic: $('#topic').value, id: editId }, () => {
      editId = ''
      cache = {}
      stage.innerHTML = ''
      render(true)
      notify('Domanda salvata!')
    })
  }
  if (form.id === 'upload') {
    const file = $('#file').files[0],
      a = $('#caption').value,
      kind = file.type.startsWith('image/') ? 'photo' : 'song'
    try {
      let bytes
      if (kind === 'photo') {
        const img = new Image(),
          src = URL.createObjectURL(file)
        img.src = src
        await img.decode()
        URL.revokeObjectURL(src)
        const cv = document.createElement('canvas'),
          scale = Math.min(1, 1100 / Math.max(img.width, img.height))
        cv.width = img.width * scale
        cv.height = img.height * scale
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
        bytes = await (await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.84))).arrayBuffer()
      } else {
        if (file.size > 8000000) return notify('Scegli un MP3 sotto gli 8 MB')
        bytes = await file.arrayBuffer()
      }
      cmd('media', { bytes, a, kind }, () => {
        notify('File caricato!')
        if ($('#caption')) $('#caption').value = ''
      })
    } catch {
      notify('Formato non letto. Prova con JPG, PNG oppure MP3.')
    }
  }
})
function updateDrawingTime(seconds) {
  if ($('#drawTime')) $('#drawTime').value = ''
  if (S.phase === 'lobby') {
    config.drawSeconds = seconds
    render()
  } else cmd('drawSeconds', seconds, () => notify('Durata dei disegni · ' + seconds + ' s'))
}
stage.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-op]')
  if (!b) return
  const op = b.dataset.op,
    v = b.dataset.v,
    n = Number(v),
    plan = config.plan
  if (tv && !['soundTV', 'musicTV', 'fs'].includes(op)) return
  switch (op) {
    case 'skinMenu':
      return openSettings(true)
    case 'costMenu':
      return openSettings(false)
    case 'retry':
      if (!b.disabled && b.dataset.quote) return cmd('retry', JSON.parse(b.dataset.quote))
      return
    case 'fs':
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen?.().catch(() => notify('Usa F11 per lo schermo intero'))
      return
    case 'soundTV':
      sound = !sound
      bedBlocked = false
      if (sound) sfx('moo')
      b.textContent = sound ? 'Audio attivo' : 'Attiva audio'
      if ($('[data-op="musicTV"]')) $('[data-op="musicTV"]').textContent = bedLabel()
      music()
      return
    case 'musicTV':
      if (!bedBlocked) bedLevel = (bedLevel + 1) % musicLabels.length
      bedBlocked = false
      try {
        localStorage.setItem('olivariMusic', String(bedLevel))
      } catch {}
      b.textContent = bedLabel()
      if (!sound) notify('Premi Attiva audio per ascoltare la TV')
      music()
      return
    case 'face':
    case 'color':
    case 'hat':
      draft[op] = n
      break
    case 'random':
      draft.face = Math.floor(Math.random() * faces.length)
      draft.hat = Math.floor(Math.random() * 5)
      draft.color = Math.floor(Math.random() * 6)
      break
    case 'edit':
      edit = true
      draft = null
      break
    case 'cancel':
      edit = false
      draft = null
      break
    case 'vote':
      return cmd('answer', v)
    case 'buzz':
      if (navigator.vibrate) navigator.vibrate(45)
      return cmd('answer', true)
    case 'answer':
      return cmd('answer', n)
    case 'react':
      return react(n)
    case 'pen':
      pen = n
      break
    case 'width':
      width = width === 8 ? 22 : 8
      break
    case 'undoInk':
      return socket.emit('ink', 'undo')
    case 'clear':
      if (confirm('Pulire la lavagna?')) socket.emit('ink', 'clear')
      return
    case 'tab':
      tab = v
      window.scrollTo(0, 0)
      stage.innerHTML = ''
      cache = {}
      break
    case 'editQ':
      editId = v
      stage.innerHTML = ''
      cache = {}
      window.scrollTo(0, 0)
      break
    case 'recallMode':
      return setRecall({ mode: v })
    case 'recallConfirm':
      return setRecall({ confirm: !!n })
    case 'clearRecall':
      if (confirm('Azzerare la memoria di tutte le partite? Le classifiche restano salvate.'))
        cmd('clearRecall', true, () => notify('Memoria azzerata. Albo d’oro conservato.'))
      return
    case 'preset':
      choosePreset(n)
      break
    case 'pictures':
      selectPictures(v)
      break
    case 'allSpecials':
      config.autoSpecials = false
      break
    case 'special': {
      const full = Object.keys(plan).length === 1 && plan.quiz === specialCount() && plan.quiz > 0
      config.specials = config.specials.includes(v) ? config.specials.filter((t) => t !== v) : [...config.specials, v]
      if (full && specialCount()) plan.quiz = specialCount()
      break
    }
    case 'group': {
      if (config.groups.includes(v) && config.groups.length === 1) return notify('Tieni almeno una categoria o scegli Solo foto.')
      const total = () => meta.groups.reduce((n, g) => n + (config.groups.includes(g.id) ? g.count : 0), 0)
      const full = plan.mystery === total()
      config.groups = config.groups.includes(v) ? config.groups.filter((id) => id !== v) : [...config.groups, v]
      if (plan.mystery) plan.mystery = full ? total() : Math.min(plan.mystery, total())
      break
    }
    case 'more':
      plan[v] = Math.min(
        v === 'photo' ? Math.max(meta.presets['Solo ritratti'].photo, S.media.filter((m) => m.kind === 'photo').length)
          : v === 'mystery' ? meta.groups.reduce((n, g) => n + g.count, 0) : 30,
        (plan[v] || 0) + 1,
      )
      break
    case 'less':
      if (v === 'mystery' && plan.mystery === 1 && plan.photo) {
        selectPictures('photos')
        break
      }
      if (plan[v] > 1) plan[v]--
      else delete plan[v]
      break
    case 'up': {
      const combined = plan.photo && plan.mystery
      const a = Object.entries(plan).filter(([k]) => !combined || k !== 'mystery'),
        i = a.findIndex(([k]) => k === v)
      if (i > 0) {
        ;[a[i - 1], a[i]] = [a[i], a[i - 1]]
        config.plan = Object.fromEntries(
          a.flatMap((pair) => (combined && pair[0] === 'photo' ? [pair, ['mystery', plan.mystery]] : [pair])),
        )
      }
      break
    }
    case 'theme':
      config.topics = config.topics.includes(v) ? config.topics.filter((x) => x !== v) : [...config.topics, v]
      break
    case 'all':
      config.topics = [...meta.themes]
      break
    case 'none':
      config.topics = []
      break
    case 'speed':
      config.scale = n
      break
    case 'drawTime':
      return updateDrawingTime(n)
    case 'mix':
      if (S.phase !== 'lobby') return cmd('mix', !S.mixed)
      config.mixed = !config.mixed
      break
    case 'level':
    case 'progressive': {
      const current = S.phase === 'lobby' ? config : S.difficulty
      const setting = {
        level: op === 'level' ? n : current.level,
        progressive: op === 'progressive' ? !current.progressive : current.progressive,
      }
      if (S.phase !== 'lobby')
        return cmd('level', setting, () => notify('Difficoltà aggiornata · +' + setting.level + '%'))
      Object.assign(config, setting)
      break
    }
    case 'automatic':
      config.auto = !config.auto
      break
    case 'quiet':
      config.quiet = !config.quiet
      break
    case 'start':
      return cmd('start', config)
    case 'again':
      return cmd('new', true)
    case 'reset':
      if (confirm('Azzerare la sala e i punti attuali?')) cmd('new', false)
      return
    case 'plus':
    case 'minus':
      return cmd('score', { id: v, delta: (op === 'plus' ? 1 : -1) * Number($('#amount').value) })
    case 'delete':
    case 'remove':
    case 'finish':
    case 'nextMode':
    case 'skip':
    case 'undo':
      if (
        confirm(
          {
            remove: 'Rimuovere ' + nameOf(v) + ' dalla sala?',
            delete: 'Eliminare questo contenuto?',
            finish: 'Terminare la partita e mostrare il podio?',
            nextMode: S.mixed
              ? 'Saltare tutti i turni rimasti di questo gioco?'
              : 'Saltare al prossimo gioco?',
            skip: 'Saltare questo turno?',
            undo: 'Stornare l’ultimo movimento non annullato?',
          }[op],
        )
      )
        cmd(op, v)
      return
    default:
      return cmd(op, v)
  }
  render()
})
