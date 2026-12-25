'use strict'
// Solo dati pubblici: lo stesso stato ricevuto dalla TV interattiva.
const O = require('./public/occhio')
const Scena = require('./public/scena')
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
  )
const skins = { natale: '#00493e', mezzanotte: '#19205a', compleanno: '#812967', studio: '#401474' }
const inks = ['#23133d', '#ed285d', '#0078e9', '#04af7b', '#f79400', '#8c44e2', '#84432c', '#fff']
function pad(lines) {
  let body = '',
    key
  for (const [x, y, a, b, color, width] of lines) {
    const next = color + ',' + width
    if (next !== key) {
      if (key) body += '"/>'
      body += `<path stroke="${inks[color]}" stroke-width="${width}" d="`
      key = next
    }
    body += `M${x} ${y}L${a + 0.01} ${b}`
  }
  if (key) body += '"/>'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" stroke-linecap="round" fill="none"><rect width="1000" height="700" fill="#fff"/>${body}</svg>`
}
const icon = (x) => `<img class="tile" src="/i/${x.codePointAt(0).toString(16)}.svg" alt="${esc(x)}">`
function frame(s, modes, lines, cheers, last) {
  const { phase: p, card: c, players: ps, skin } = s,
    k = c?.k,
    mode = c?.gallery && p === 'intro' ? O.gallery : modes[k]
  const name = (id) => esc(ps.find((a) => a.id === id)?.name)
  const ratio = s.duration ? s.left / s.duration : 0
  const rank = p === 'end' || s.board
  const title = rank ? 'Classifica' : mode ? mode[1] : O.themes[skin][1]
  const timing = !!s.duration && !rank && (s.auto || !['intro', 'result'].includes(p))
  let foot = '',
    main = '',
    voice = '',
    image = ''
  if (rank) {
    const list = ps.map(
      (x) =>
        `<span class="score">${1 + ps.findIndex((y) => y.score === x.score)}° ${esc(x.name)} <b>${x.score} pt</b></span>`,
    )
    main = `<h1>${p === 'end' ? 'Campioni di famiglia!' : 'La classifica'}</h1>${list.join(' ')}`
  } else if (p === 'lobby') {
    main = `<div class="ticket"><img src="/qr.png?ip=${encodeURIComponent(s.url)}" alt="QR"><h2>Entra in gara!</h2>${esc(s.url.slice(7))}</div>
   <div class="logo">${skin === 'natale' ? '<img src="/muu.svg" alt="">' : icon(O.themes[skin][2])}<br>OLIVARI <b>SHOW!</b></div>`
    foot = `In sala · ${ps.length} &nbsp; ${ps.map((x) => esc(x.name)).join(' · ')}`
  } else if (p === 'intro') {
    main = `<h2>Turno ${s.i + 1} di ${s.size}</h2><h1>${title}</h1><p>${esc(mode[3])}</p>`
  } else if (p === 'prepare') {
    main = `<h1>${name(s.actor)} si prepara…</h1>L’artista dà il via dal telefono.`
  } else if (p === 'watch') {
    main = '<h2>Occhi aperti!</h2>' + c.pic.map((x, i) => (i && i % 3 === 0 ? '<br>' : '') + icon(x)).join('')
  } else if (p === 'bet') {
    main = '<h1>Quanto rischi?</h1>Scegli sul telefono · 50, 100, 200 o 500 punti'
  } else {
    if (k === 'draw') image = pad(lines)
    if (['photo', 'mystery'].includes(k)) {
      const src = c.file
        ? '/file/' + encodeURIComponent(c.file)
        : '/i/' + c.pic.codePointAt(0).toString(16) + '.svg'
      image = `<div class="object"><img id="pic" src="${src}" alt=""></div>`
    }
    if (p === 'result') {
      const o = s.outcome
      main = `<h2>${o.winner ? name(o.winner) + ' ha indovinato!' : 'La risposta'}</h2><h1>${esc(o.a)} ${esc(o.note)}</h1>${image}`
      if (c.explanation) main += `<div class="quizWhy"><strong>Lo sapevi?</strong><br>${esc(c.explanation.text)}<br><small>${esc(c.explanation.signature)}</small></div>`
      if (c.fact) main = `<h2>${o.winner ? name(o.winner) + ' ha indovinato!' : 'La risposta'}</h2>
        <div class="bio">${image}<div><strong>${esc(c.tag)}</strong><h1>${esc(o.a)}</h1>${esc(c.fact)}</div></div>`
      foot = o.votes
        ? o.votes.map(([id, n]) => name(id) + ' · ' + n).join(' &nbsp; ')
        : o.rows
            .map((r) => name(r.id) + ' <b>' + (r.delta > 0 ? '+' : '') + r.delta + '</b>')
            .join(' &nbsp; ')
    } else {
      if (c.topic) main = `<h2>ARGOMENTO &nbsp; / &nbsp; ${esc(c.topic)}</h2>`
      main += `<h1>${esc(c.q)}${s.actor ? ' · ' + name(s.actor) : ''}</h1>${image}`
      if (c.options)
        main += c.options
          .map((v, i) => `<span class="answer a${i}"><strong>${'ABCD'[i]}</strong> ${esc(v)}</span>`)
          .join('')
      else if (k === 'wheel') main += `<p class="phrase">${esc(c.phrase)}</p>`
      else if (k === 'film') main += '<p class="film">' + esc(c.pic) + '</p>'
      else if (k === 'song') main += '<p>Ascolta il brano dal PC con la TV completa.</p>'
      if (s.fog) {
        const offer = s.offer || O.price(s.rules, ratio)
        main += `<h2>Premio +${offer.prize} pt &nbsp; Errore −${offer.penalty} pt</h2>`
      }
      foot = c.buzzer
        ? 'Premi LO SO! sul telefono e rispondi a voce.'
        : 'Risposte · ' + s.submitted + ' di ' + ps.length
    }
  }
  if (!rank && (s.buzz || s.paused)) voice = s.buzz ? name(s.buzz) + ' risponde!' : 'Pausa merenda'
  const left = timing ? Math.max(0, Math.ceil(s.left / 1000)) + ' s' : ''
  const fog = p === 'live' && ['photo', 'mystery'].includes(k) ? Math.pow(ratio, 1.75) : 0
  return {
    skin: skins[skin],
    classes: [
      'basic',
      skin,
      s.quiet ? 'quiet' : '',
      Scena.enabled(s) ? 'show' : '',
      c?.q?.length > 86 || c?.options?.some((x) => String(x).length > 32) ? 'long' : '',
      p === 'live' && s.left <= 5000 ? 'rush' : '',
      p === 'end' || p === 'result' ? 'applause' : '',
    ].join(' '),
    showcase: Scena.strip(s),
    sceneKey: [s.stamp, s.skin, s.quiet].join('/'),
    title,
    main,
    foot,
    voice,
    left,
    blur: Math.round(fog * 42),
    cover: Math.ceil(fog * 100),
    cheers: cheers ? icon(['😂', '👏', '🔥', '❤', '😎', '🐮'][last]) + ' Tifo · ' + cheers : '',
  }
}
function page(f) {
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Olivari Show · TV leggera</title>
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <noscript><meta http-equiv="refresh" content="2"></noscript>
 <link rel="stylesheet" href="/base.css">
 <link rel="stylesheet" href="/scena.css">
 <style>body{background-color:${f.skin}}#pic{clip:rect(0,100vh,${(1 - f.cover / 100) * 40}vh,0)}
 @supports (filter:blur(1px)) or (-webkit-filter:blur(1px)){#pic{clip:auto;filter:blur(${f.blur}px);-webkit-filter:blur(${f.blur}px)}}</style></head>
 <body class="${f.classes}"><div id="snow"><div></div><div></div><span class="mast"></span></div><div class="top"><b id="left">${f.left}</b><strong>OLIVARI SHOW</strong> &nbsp; <span id="title">${f.title}</span></div>
 <div id="main">${f.main}</div>
 <div id="showcase">${f.showcase}</div>
 <div id="foot">${f.foot}</div><div id="cheers">${f.cheers}</div>
 <div id="voice" style="display:${f.voice ? 'block' : 'none'}">${f.voice}</div>
 <div id="error" style="display:none">Riconnessione al PC… Controlla il Wi-Fi e la finestra di avvio.</div>
 <script src="/base.js"></script></body></html>`
}
module.exports = { frame, page }
