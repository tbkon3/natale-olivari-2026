'use strict'
// La regia non passa risposte né preferenze al pubblico.
const Scena = (() => {
  const topics = {
    Melegnano: 'Il VAR di Melegnano sta scaldando il panettone.',
    Lodi: 'A Lodi si sono affacciati tutti. Niente figuracce!',
    Gesù: 'Se la sai, è già un piccolo miracolo.',
    Saldatura: 'È una domanda che unisce la famiglia. Per sempre.',
    GTA: 'Parcheggiate il panettone e prendete il telefono!',
    Bistro: 'Chef, al tavolo degli zii chiedono un aiutino!',
    'Intelligenza artificiale': 'Ho chiesto a un robot. Dice di chiedere alla nonna.',
    Rolex: 'Lo zio controlla il polso. Il tempo scappa lo stesso!',
    Judo: 'Cintura nera di bis. Il panettone si è arreso.',
    Farmaci: 'La zia prescrive due risate dopo i pasti.',
    Mucche: 'Mia cugina è nella domanda. Io mi astengo!',
    Natale: 'Babbo Natale vede tutto. Anche chi sbircia.',
    Nostalgia: 'Questa la sapevo. Poi ho riavvolto troppo.',
  }
  const lines = [
    'Zio, il telecomando non vale come telefono!',
    'Ho visto una zia suggerire con le sopracciglia.',
    'Chi copia sparecchia. Ho già contato i piatti!',
    'Nonna giura che era facile. Dopo la soluzione.',
    'La giuria ha chiesto un minuto di masticazione.',
    'La risposta è sulla punta della… forchetta.',
    'Ho letto il pensiero dello zio. Era lasagna.',
    'Niente aiutini! Il gatto ha già giocato.',
    'C’è chi ci pensa e chi ha già dato la colpa al Wi-Fi.',
    'Lo zio ha un piano B. E pure uno C e uno D.',
    'Riunione di famiglia? No, si risponde da soli!',
    'Chi perde lava i piatti. Ora sì che vi vedo attenti!',
  ]
  const faces = Array.from('🐮🐷🐸🦊🐱🐼🐵🐶🐙🐨🐯🐰🐻🦁🦆🐥🐹🐲🦉🐝🦋🦖🦄🐧')
  const img = (x, cls = '') => `<img class="${cls}" src="/i/${x.codePointAt(0).toString(16)}.svg" alt="">`
  const enabled = (s) =>
    s.phase === 'live' && !s.board && !!(s.card?.options || ['vote', 'number'].includes(s.card?.k))
  function line(s, t) {
    const n = s.submitted,
      m = s.players.length,
      part = Math.max(0, Math.floor((s.duration - t) / 6000))
    if (n && n === m) return 'Tutti pronti! Ora potete litigare sulla risposta.'
    if (t <= 5000) return 'Cinque… quattro… zio, quello è il volume!'
    if (n === 1 && m > 1 && part === 0) return 'Un fulmine! O gli è caduto il dito?'
    if (n && m - n === 1) return 'Ne manca uno! Mandiamo i soccorsi?'
    if (!part && topics[s.card.topic]) return topics[s.card.topic]
    return lines[(s.i * 5 + part) % lines.length]
  }
  function crowd(s) {
    const n = s.submitted,
      m = s.players.length
    const audience = s.players
      .slice(0, 6)
      .map(
        (p, i) =>
          `<span class="fan fan${i}" style="animation-delay:-${i * 0.27}s">${img(faces[p.face])}</span>`,
      )
      .join('')
    const spark = n
      ? Array.from(
          { length: 11 },
          (_, i) =>
            `<i class="spark" style="left:${i * 10}%;background:${['#ff3d68', '#ffdd50', '#87fff0'][i % 3]};animation-delay:${(i % 4) * 0.06}s"></i>`,
        ).join('')
      : ''
    return `<div class="tribuna${n ? ' ola' : ''}">${audience}${spark}</div><div class="counter">RISPOSTE &nbsp;<b>${n} / ${m}</b><div class="meter"><div style="width:${(100 * n) / (m || 1)}%"></div></div></div>`
  }
  function strip(s, t = s.left) {
    if (!enabled(s)) return ''
    const xmas = s.skin === 'natale'
    const host = xmas
      ? `<img class="hostM" src="/${s.quiet ? 'muu' : 'mimi'}.svg" alt="">`
      : img('🐮', 'hostM')
    return `<div class="skit${xmas ? ' xmas' : ''}">
     <div class="plinth"></div>${host}<div class="powStar">✦</div>
     <div class="talk"><div class="tag">★ MIMÌ AL MICROFONO ★</div><div class="speech"><span id="joke">${line(s, t)}</span></div></div>
     <div id="stands">${crowd(s)}</div>
   </div>`
  }
  return { strip, line, crowd, enabled }
})()
if (typeof module !== 'undefined') module.exports = Scena
