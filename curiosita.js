'use strict'
// Testo, soluzione e sei alternative. La firma viene inviata solo alla soluzione.
const items = [
  {
    topic: 'Natale e tradizioni',
    row: 'Quale festa dell’antica Roma si celebrava a dicembre con banchetti e scambi di doni?|I Saturnali|Le Olimpiadi|Il Carnevale|Il Black Friday|I Lupercali|I Floralia|I Baccanali',
    why: 'A dicembre i Romani festeggiavano Saturno. Durante i Saturnali si scambiavano doni e si allentavano le regole sociali. La somiglianza col Natale, da sola, non dimostra una discendenza diretta.',
    signature: 'Spunto di Sheldon Cooper · 2×11',
  },
  {
    topic: 'Natale e tradizioni',
    row: 'Nelle decorazioni natalizie medievali, che cosa simboleggiavano i rami sempreverdi per i cristiani?|La vita eterna e il ritorno della primavera|Il potere dei re|Le vittorie militari|La pazienza dei parenti|Il buon esito dei viaggi|La fine delle tasse|La ricchezza delle città',
    why: 'Nei registri inglesi del tardo Medioevo figurano acquisti invernali di agrifoglio ed edera. Il verde che resisteva al freddo richiamava la vita eterna e il risveglio della natura.',
    signature: 'Spunto di Sheldon Cooper · 2×11',
  },
  {
    topic: 'Natale e tradizioni',
    row: 'Quale scienziato nacque il 25 dicembre 1642 secondo il calendario allora in uso in Inghilterra?|Isaac Newton|Albert Einstein|Marie Curie|L’inventore del puntale|Galileo Galilei|Johannes Kepler|Gottfried Leibniz',
    why: 'In Inghilterra era ancora in uso il calendario giuliano. Lo stesso giorno, nel calendario gregoriano che usiamo oggi, era il 4 gennaio 1643. Un compleanno, due date!',
    signature: 'Spunto di Sheldon Cooper · 3×11',
  },
  {
    topic: 'Misteri e religione',
    row: 'Quale fenomeno ha permesso di imitare in laboratorio la liquefazione attribuita a San Gennaro?|La tissotropia|La fotosintesi|La combustione|Il calore degli applausi|La sublimazione|La capillarità|La condensazione',
    why: 'Nel 1991 Garlaschelli, Ramaccini e Della Sala descrissero un gel che si fluidifica se scosso e si rassoda a riposo. Dimostrarono che l’effetto è riproducibile. Il contenuto dell’ampolla resta da identificare.',
    signature: 'Garlaschelli e colleghi · Nature, 1991',
  },
  {
    topic: 'Misteri e religione',
    row: 'Le fotografie delle stimmate di Padre Pio, da sole, che cosa permettono di verificare?|L’aspetto dei segni visibili|Che furono un miracolo|Che si trattava di un trucco|Il pensiero del fotografo|La causa esatta dei segni|L’ora in cui comparvero|Come si formarono le ferite',
    why: 'Una fotografia può documentare una ferita. Per ricostruirne la causa servono prove su come si è formata. La sola immagine non dimostra né un miracolo né una frode.',
    signature: 'CICAP · Stimmate e fenomeni mistici',
  },
  {
    topic: 'Misteri e religione',
    row: 'Nel presepe ne mettiamo tre. Quanti Magi indica il Vangelo di Matteo?|Il numero non è indicato|Tre|Dodici|Un pullman intero|Due|Quattro|Sette',
    why: 'Matteo elenca tre doni, oro, incenso e mirra. Non precisa quanti fossero i visitatori, non ne dà i nomi e non li chiama re. Contare i pacchi non basta per contare gli invitati!',
    signature: 'Matteo 2,1–12 · Udienza del 22 dicembre 2021',
  },
  {
    topic: 'Misteri e religione',
    row: 'A quale periodo risalgono i campioni della Sindone di Torino secondo il test al carbonio 14 del 1988?|Al Medioevo|Al primo secolo d.C.|Alla preistoria|Al pranzo di ieri|All’epoca napoleonica|All’età del bronzo|Al Cinquecento',
    why: 'I laboratori di Arizona, Oxford e Zurigo datarono il lino campionato tra il 1260 e il 1390 d.C. con il 95% di confidenza. Il risultato riguarda i campioni e non spiega come si formò l’immagine.',
    signature: 'Damon e colleghi · Nature, 1989',
  },
  {
    topic: 'Zodiaco e oroscopi',
    row: 'Perché i segni dello zodiaco tropicale sono oggi sfasati rispetto alle costellazioni omonime?|Per la precessione degli equinozi|Per le fasi lunari|Per i fusi orari|Per l’ora legale|Per la nutazione soltanto|Per la rotazione quotidiana|Per gli anni bisestili',
    why: 'L’asse terrestre cambia lentamente direzione, come quello di una trottola. L’equinozio si sposta rispetto alle stelle. I segni tropicali restano 12 settori di 30° ancorati all’equinozio.',
    signature: 'NASA · Università del Texas',
  },
  {
    topic: 'Zodiaco e oroscopi',
    row: 'Su 173.709 persone, quanto ha aiutato il segno zodiacale a prevedere la personalità?|Non ha mostrato capacità predittiva|Prevedeva tutto|Funzionava solo per i Leone|Solo con Mercurio in pausa|Prevedeva l’estroversione|Prevedeva la precisione|Prevedeva l’apertura mentale',
    why: 'Jackson Lu e colleghi hanno confrontato i segni con cinque tratti della personalità. Il segno non li prevedeva. Anche su 32.878 persone non prevedeva il rendimento sul lavoro.',
    signature: 'Lu e colleghi · Journal of Personality and Social Psychology',
  },
  {
    topic: 'Zodiaco e oroscopi',
    row: 'Tre profili psicologici per ogni tema natale. Nel test in doppio cieco di Carlson gli astrologi batterono il caso?|No, non superarono il caso|Sì, nel 90% dei casi|Sì, sempre|Solo dopo mezzanotte|Sì, in 80 abbinamenti|Sì, con 70 centri|Sì, con 100 centri',
    why: 'Nel test pubblicato su Nature gli astrologi azzeccarono 40 prime scelte su 116. Tirando a indovinare fra tre profili ce ne aspetteremmo circa 39. Le stelle non hanno battuto il sorteggio.',
    signature: 'Shawn Carlson · Nature, 1985',
  },
  {
    topic: 'Brindisi e bollicine',
    row: 'Un cucchiaino nel collo dello champagne aperto trattiene le bollicine meglio che lasciarlo aperto senza nulla?|No, nessun vantaggio misurabile|Sì, se è d’argento|Sì, se è lungo|Solo se è della nonna|Sì, se è d’acciaio|Sì, se resta sospeso|Sì, se è capovolto',
    why: 'I laboratori del Comité Champagne pesarono le bottiglie fino a 72 ore. Aperte, con o senza cucchiaino, persero lo stesso peso per la fuga di CO₂. Il tappo ermetico conservò meglio le bollicine.',
    signature: 'Comité Champagne · Prove del 1994',
  },
  {
    topic: 'Brindisi e bollicine',
    row: 'Nel test di Richard Zare, gli assaggiatori sapevano quali bottiglie avevano avuto il cucchiaino?|No, era un assaggio alla cieca|Sì, tutte erano etichettate|Sì, scelsero loro i cucchiai|Sì, lo disse il sommelier|Solo quelle con l’argento|Solo quelle con l’acciaio|Solo al secondo bicchiere',
    why: 'A Stanford nel 1994 otto persone valutarono dieci bottiglie senza sapere come erano state conservate. Dopo 26 ore, né il cucchiaino d’argento né quello d’acciaio davano un vantaggio.',
    signature: 'Richard Zare · Stanford, 1994',
  },
  {
    topic: 'Brindisi e bollicine',
    row: 'Birra aperta a metà cena. Che cosa aiuta davvero a conservare la CO₂ rimasta?|Tappo ermetico e frigorifero|Un cucchiaino d’argento|Un tovagliolo sul collo|Un brindisi di incoraggiamento|Un cucchiaino freddo|Un tappo forato|Una forchetta nel collo',
    why: 'Il cucchiaino lascia uscire il gas. Con un tappo adatto la CO₂ si accumula sopra la birra e ne limita la perdita. A parità di pressione, il liquido freddo trattiene più CO₂. È la stessa fisica dello spumante.',
    signature: 'Legge di Henry · ACS Omega, 2021',
  },
  {
    topic: 'Fisco e burocrazia',
    row: 'La srl dello zio conserva a norma le fatture elettroniche. Deve tenere anche le stampe per 10 anni?|No, basta la conservazione digitale a norma|Sì, per ogni fattura|Sì, ma solo per quelle ricevute|Sì, in un faldone benedetto|Sì, solo sopra i 1.000 euro|Sì, solo per quelle emesse|Sì, per le fatture di dicembre',
    why: 'Per la srl i 10 anni valgono anche per le fatture elettroniche. La stampante può andare in ferie! Il servizio gratuito dell’Agenzia delle Entrate richiede adesione. La sola consultazione non basta.',
    signature: 'Art. 2220 c.c. · Agenzia delle Entrate',
  },
  {
    topic: 'Spazio e gravità',
    row: 'Sulla Stazione Spaziale Internazionale fluttuano sia l’astronauta sia il suo panettone. Perché?|Cadono insieme alla stazione|Lì la gravità è zero|La Luna annulla la gravità terrestre|Il panettone è lievitato troppo|La cabina scherma la gravità|Il vuoto cancella il peso|I motori li spingono verso l’alto',
    why: 'A circa 400 km di quota la gravità è ancora quasi il 90% di quella al suolo. Tutto cade insieme verso la Terra. La stazione corre così veloce di lato che, mentre cade, segue la curvatura terrestre e resta in orbita.',
    signature: 'NASA · Microgravità e caduta libera',
  },
  {
    topic: 'Euro digitale',
    row: 'Lo zio vuole pagare il caffè in euro digitali. Che cosa prevede la BCE per la seconda metà del 2027?|Un test con utenti selezionati|Il lancio per tutti|Il ritiro delle banconote|Il resto in gettoni del bar|Il blocco dei pagamenti in contanti|La conversione automatica dei conti|Una nuova valuta con un suo cambio',
    why: 'Il test coinvolgerà personale dell’Eurosistema. La data per tutti è ancora da decidere. Con l’euro digitale pagheresti in moneta di banca centrale, anche senza Internet. Potresti ancora usare il contante.',
    signature: 'BCE · Dicembre 2026',
  },
]
const topics = [...new Set(items.map((item) => item.topic))]
const rows = Object.fromEntries(topics.map((topic) =>
  [topic, items.filter((item) => item.topic === topic).map((item) => item.row)]))
const byQuestion = new Map(items.map((item) => [item.row.split('|')[0], item]))
function lookup(card) {
  if (!card || card.custom || !topics.includes(card.topic)) return
  const key = (card.original?.q || card.q).split(' → ')[0]
  return byQuestion.get(key)
}
module.exports = { items, topics, rows, lookup }
