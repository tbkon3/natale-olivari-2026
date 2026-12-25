'use strict'
const { quiz, extraAlternatives, icons, numbers, extraNumbers } = require('./contenuti')
const levels = [0, 15, 30, 45]
// In ordine di domanda. A ogni livello un distrattore comico cede il posto
// a un'alternativa più vicina alla soluzione, partendo dall'ultima opzione.
const alternatives = {
  Melegnano: [
    'Olona|Seveso|Ticino',
    'Visconteo|Borromeo|Estense',
    'Di San Martino|Delle Grazie|Di San Giorgio',
    'Genova|Firenze|Bologna',
    'Melegnanini|Melegnatesi|Melegnesi',
    'Sud-ovest|Nord-est|Nord-ovest',
    'Meloni|Melagrane|Meline',
  ],
  Lodi: [
    'Serio|Ticino|Oglio',
    'Del Duomo|Della Repubblica|Del Broletto',
    'Federico II|Carlo Magno|Enrico VI',
    'Bela Lodi a cubetti|Taleggio|Quartirolo',
    'LC|LA|LD',
    'Le elogi|Le lusinghi|Le esalti',
    'Lodi Antica|Lodi Nuova|Lodi sul Po',
  ],
  Gesù: [
    'Gerusalemme|Cafarnao|Nazaret',
    'Mosto di fichi|Succo di melograno|Olio d’oliva',
    '13|10|11',
    'Carpentiere|Esattore|Vignaiolo',
    'Oronte|Tigri|Eufrate',
    'In una culla|In un cesto|Su un giaciglio di lana',
    'Uova|Datteri|Frutti',
  ],
  Saldatura: [
    'Del cavo di massa|Del filo nella bobina|Di una guaina isolante',
    'Anello|Angolo retto obbligato|Asse fisso',
    'Due lastre di vetro|Due tessuti|Due fogli di carta',
    'Tantalio|Torio|Tecnezio',
    'TIG|MMA|MIG',
    'A quadretti|A reticolo decorativo|A scatto magnetico',
    'Lasciare la mancia|Versare un acconto|Dividere la spesa',
  ],
  GTA: [
    'Grand Touring Auto|Great Theft Auto|Grand Traffic Action',
    'San Fierro|Liberty City|Las Venturas',
    '2|4|6',
    'Distintivi|Sirene|Teschi',
    'Electronic Arts|Ubisoft|Activision',
    'Vice Town|Miami Vice|Vice County',
    '6|9|4',
  ],
  Bistro: [
    'Una crêpe ripiena|Una focaccia|Un soufflé dolce',
    'Prosciutto crudo|Pancetta affumicata|Petto di tacchino',
    'Abbinamenti di tè|Distillazione industriale|Fermentazione del pane',
    'Porro|Scalogno|Sedano',
    'Serve un contorno|Chiede il bis|Presenta il menù',
    'Topinambur|Pastinaca|Patate dolci',
    'Una sfoglia di cioccolato|Un disco di frolla|Uno strato di meringa',
  ],
  'Intelligenza artificiale': [
    'Il testo già generato|L’archivio della chat|Il codice del modello',
    'Sovraaddestramento|Latenza|Compressione',
    'AGI|ML|IT',
    'Un archivio di messaggi|Un protocollo per email|Un filtro antispam',
    'Teaching|Thinking|Reading',
    'Predittiva del meteo|Di sola classificazione|Di solo riconoscimento',
    'Scrivi qualcosa di buffo|Fammi ridere con gli animali|Scrivi battute sulle mucche',
  ],
  Rolex: [
    'Una stella|Una croce|Uno scudo',
    'Air-King|Explorer|Sky-Dweller',
    'Il giorno della settimana|Il mese|Un secondo fuso',
    'Cozza|Vongola|Conchiglia di capasanta',
    'Germania|Regno Unito|Francia',
    'Monaco|Speedmaster|Nautilus',
    '61 secondi|58 secondi|59,5 secondi',
  ],
  Judo: [
    'Sul ring|Su una pedana di legno|Su una pista di scherma',
    'Thailandia|Mongolia|Vietnam',
    'Morihei Ueshiba|Gichin Funakoshi|Mas Oyama',
    'Un singolo waza-ari|Uno shido|Uno yuko',
    'Jujitsuka|Karateka|Aikidoka',
    'La fascia per i capelli|Il bavero|Il risvolto della giacca',
    'Kyoto|Osaka|Seul',
  ],
  Farmaci: [
    'Ricettario|Prontuario|Breviario',
    'Eccipiente|Rivestimento|Aroma',
    'Flacone|Fiala|Bustina',
    'Croce gialla|Stella verde|Mezzaluna verde',
    'Farmacia|Farmacologia|Farmaceutica',
    'Confezione|Foglietto|Scatola',
    'Alberghiera|Di laboratorio culinario|Di pasticceria',
  ],
  Mucche: [
    'Puledrino|Agnellino|Capretto',
    'Bramire|Grugnire|Nitrire',
    '3|5|6',
    'Fermentazione alcolica|Deglutizione semplice|Lievitazione',
    'Chianina|Piemontese|Marchigiana',
    'Fiore Sardo|Pecorino Toscano|Pecorino Siciliano',
    'Fienile|Granaio|Ovile',
  ],
  Natale: [
    'Un festone da tavola|Un centrotavola|Un portacandela da tavolo',
    'Panforte|Pandolce|Panpepato',
    '91|75|89',
    'San Silvestro|Santa Lucia|San Nicola',
    'Torino|Brescia|Bergamo',
    '10|15|9',
    'Cenere|Legna|Sale',
  ],
  Nostalgia: [
    'Una cartuccia per console|Un CD riscrivibile|Un disco da 45 giri',
    'Chi girava la manopola del volume|Chi cambiava antenna|Chi regolava la luminosità',
    'Teletext Plus|Videotel|Telex',
    'Musicassetta|Pellicola Super 8|Videodisco',
    'Citofono a pulsanti|Segreteria digitale|Cercapersone',
    'Le diapositive già proiettate|Una scheda di memoria|Una stampa laser del telefono',
    'Nastro magnetico|MiniDisc|CD audio',
    'Un distributore di schede|Un centralino digitale|Una radio a gettoni',
  ],
}
for (const [topic, rows] of Object.entries(extraAlternatives)) (alternatives[topic] ??= []).push(...rows)
// Sostituzioni per le carte il cui testo suggerisce già la risposta.
const harder = {
  'Melegnano:6': 'Quante lettere diverse ci sono in MELEGNANO?|7|6|8|9',
  'Lodi:5': 'Dalla rifondazione di Lodi nel 1158 al 1250 quanti anni passano?|92|82|102|98',
  'Gesù:6': 'Nel racconto dei cinque pani, quanti pesci ci sono prima del miracolo?|Due|Tre|Cinque|Sette',
  'Saldatura:2': 'Nella sigla TIG, la I descrive un gas…|Inerte|Ionico|Isolante|Incandescente',
  'GTA:6':
    'Se GTA V fosse seguito da un capitolo con numero romano IX, di quanti numeri si salterebbe avanti?|4|3|5|6',
  'Bistro:5': 'Quale ortaggio ordini chiedendo dei poireaux al bistrot?|Porri|Piselli|Peperoni|Patate',
  'Intelligenza artificiale:6':
    'Un filtro segnala come spam una mail autentica. Che errore ha fatto?|Falso positivo|Falso negativo|Vero positivo|Vero negativo',
  'Rolex:6':
    'Il Rolex dello zio segna le 3 in punto. Quanti gradi misura l’angolo minore tra le lancette di ore e minuti?|90|60|120|30',
  'Judo:5':
    'Quanti anni passarono dalla fondazione del judo nel 1882 al debutto olimpico del 1964?|82|72|92|84',
  'Farmaci:6':
    'Qual è l’ordine alfabetico corretto dei tre termini?|Capsula, cartone, cerotto|Cartone, capsula, cerotto|Cerotto, capsula, cartone|Cartone, cerotto, capsula',
  'Mucche:6':
    'In stalla ci sono solo mucche e galline. Con 8 teste e 26 zampe, quante sono le mucche?|5|3|4|6',
  'Natale:5':
    'La zia compra 4 cartelle della tombola da 15 numeri. Se nessun numero si ripete, quanti dei 90 mancano?|30|20|25|35',
  'Nostalgia:1':
    'Una cassetta da 90 minuti è divisa in due lati uguali. Quanti brani interi da 4 minuti entrano su un lato?|11|10|12|22',
  'Nostalgia:5':
    'Con un rullino da 36 pose lo zio scarta una foto ogni quattro. Quante ne salva?|27|24|28|30',
}
// Le stime aggiungono passaggi di calcolo. Ogni riga è associata alla carta in contenuti.js.
const estimates = [
  [
    'Un giro del castello dura 17 minuti. Per 7 giri con una pausa di 8 minuti, quanti minuti servono?',
    127,
    7,
    3,
  ],
  ['Quanti anni passano dalla rifondazione di Lodi del 1158 al 2000?', 842, 10, 5],
  ['A quante ore corrispondono i 40 giorni di Gesù nel deserto?', 960, 24, 12],
  ['Nove cancelli hanno 14 punti di saldatura ciascuno, altri due ne hanno 8 ciascuno. Totale?', 142, 14, 7],
  ['Quanti anni passano dall’uscita di GTA V nel 2013 al 2050?', 37, 8, 2],
  ['Al bistrot 13 menù da 27 € e 4 caffè da 2 €. Quanti euro sul conto?', 359, 27, 6],
  ['Il robot scrive 17 battute al minuto per 12 minuti, ma 9 sono doppioni. Quante ne restano?', 195, 17, 5],
  ['Quanti anni passano dal lancio del Datejust nel 1945 al 2026?', 81, 11, 4],
  ['Quanti anni passano dalla nascita del judo nel 1882 al 2025?', 143, 15, 6],
  ['Il farmacista ha 8 ripiani con 17 scatole ciascuno e ne vende 9. Quante ne restano?', 127, 17, 8],
  ['Quante zampe hanno in totale 36 mucche, 7 galline e 3 cani?', 170, 12, 4],
  ['Somma i numeri della tombola da 1 a 90 tranne il 90. Quanto ottieni?', 4005, 45, 10],
  ['Quanti anni passano dal primo passo sulla Luna nel 1969 al 2040?', 71, 12, 5],
  ['Dodici zii lasciano 2,50 € ciascuno e due cugini 4 € ciascuno. Quanti euro di mancia?', 38, 8, 3],
  ['Per quanti minuti una mucca conta le stelle in 24 ore con una pausa di 35 minuti?', 1405, 35, 15],
  ['Quanti secondi ci sono in una giornata di 24 ore meno 10 minuti?', 85800, 600, 120],
  ['Nove parenti comprano 8 regali ciascuno, ma 13 regali tornano al negozio. Quanti ne restano?', 59, 8, 3],
  [
    'Un tatami quadrato ha il lato di 8 metri. Quanti centimetri si fanno in 3 giri del bordo?',
    9600,
    800,
    400,
  ],
]
for (const row of extraNumbers) estimates.push(row.slice(3))
function sourceIndex(c) {
  return (
    quiz[c.topic]?.findIndex((x) => {
      const [q, a] = x.split('|')
      return c.k === 'tf' ? c.q.startsWith(q + ' → ') && a === c.note : c.q === q && c.a === a
    }) ?? -1
  )
}
function baseVersion(card) {
  return card.original || { q: card.q, a: card.a, options: card.options, note: card.note }
}
function supported(card) {
  if (card.custom) return false
  if (['quiz', 'tf', 'final', 'vintage'].includes(card.k))
    return sourceIndex({ ...card, ...baseVersion(card) }) >= 0
  return ['memory', 'number', 'proverb'].includes(card.k)
}
function adjust(c, level) {
  const b = (c.original ??= baseVersion(c))
  Object.assign(c, b)
  c.level = level
  const step = level / 15
  if (!step) return
  if (c.k === 'number') {
    const pos = numbers.indexOf([c.topic, b.q, b.a].join('|'))
    if (!estimates[pos]) return
    const [q, a, add, sub] = estimates[pos]
    c.q =
      q +
      (step >= 2 ? ' Aggiungi ' + add + ' al risultato.' : '') +
      (step >= 3 ? ' Poi sottrai ' + sub + '.' : '')
    c.a = a + (step >= 2 ? add : 0) - (step >= 3 ? sub : 0)
    return
  }
  if (c.k === 'memory') {
    const seen = c.pic.map((pic) => icons.find((x) => x[0] === pic)?.[1]).filter((x) => x && x !== c.a)
    let i = 0
    c.options = b.options.map((x) => (x === c.a || i >= step ? x : seen[i++]))
    return
  }
  if (c.k === 'proverb') {
    const words = b.a.split(' ')
    c.q = words.slice(0, Math.max(1, Math.ceil(words.length / 2) - step)).join(' ') + '…'
    return
  }
  const idx = sourceIndex(c)
  if (idx < 0) return
  let [q, a, ...wrong] = quiz[c.topic][idx].split('|')
  const more = alternatives[c.topic][idx].split('|')
  for (let j = 0; j < step; j++) wrong[2 - j] = more[j]
  const hard = harder[c.topic + ':' + idx]
  if (step >= 2 && hard) {
    ;[q, a, ...wrong] = hard.split('|')
    if (step === 2) wrong[2] = 'Chiedo allo zio'
  }
  if (c.k === 'tf') {
    const proposed = b.a === 'Vero' ? a : wrong[3 - step]
    c.q = q + ' → ' + proposed + ' … giusto?'
    c.note = a
  } else {
    c.q = q
    c.a = a
    // Cambia le alternative senza suggerire la posizione della soluzione.
    const source = quiz[c.topic][idx].split('|').slice(1)
    c.options = b.options.map((x) => [a, ...wrong][source.indexOf(x)])
  }
}
function upcoming(g) {
  const index = g.i + (g.phase === 'intro' || g.phase === 'bet' ? 0 : 1)
  return g.deck.slice(Math.max(0, index)).filter(supported)
}
function applyLevel(g, level, progressive) {
  if (!levels.includes(level) || typeof progressive !== 'boolean')
    throw Error('Livello di difficoltà non valido')
  g.level = level
  g.progressive = progressive
  const cards = upcoming(g)
  cards.forEach((c, i) => {
    const increments =
      progressive && cards.length > 1 ? Math.round(((3 - level / 15) * i) / (cards.length - 1)) : 0
    adjust(c, level + 15 * increments)
  })
  if (['intro', 'bet'].includes(g.phase)) g.card = g.deck[g.i]
}
function settings(g) {
  const cards = upcoming(g)
  return {
    level: cards[0]?.level ?? g.level ?? 0,
    progressive: g.progressive ?? false,
    remaining: cards.length,
    current: g.card?.level,
  }
}
module.exports = { levels, applyLevel, settings, alternatives }
