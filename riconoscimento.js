'use strict'
// Immagini e risposte restano sul server. L'identificativo non contiene indizi.
const categories = {
  icons: 'Illustrazioni',
  science: 'Scienziati',
  cinema: 'Attori e attrici',
  pop: 'Cantanti internazionali',
  animals: 'Animali',
}
const portraits = [
  ['os-owsxksf137', 'science', 'Albert Einstein', 'Fisica', 'Formulò la teoria della relatività. Vinse il Nobel per la spiegazione dell’effetto fotoelettrico.'],
  ['os-vpfp4n3fnb', 'science', 'Marie Curie', 'Fisica e chimica', 'Scoprì il polonio e il radio insieme a Pierre Curie. Vinse due Nobel, uno per la fisica e uno per la chimica.'],
  ['os-pzsyv4r42p', 'science', 'Galileo Galilei', 'Astronomia', 'Con il cannocchiale osservò quattro lune di Giove e le fasi di Venere.'],
  ['os-64117832xb', 'science', 'Charles Darwin', 'Scienze naturali', 'Spiegò come le specie si evolvono per selezione naturale. Scrisse «L’origine delle specie».'],
  ['os-b7x5vl11jn', 'science', 'Nikola Tesla', 'Ingegneria elettrica', 'Sviluppò il motore a induzione a corrente alternata e inventò la bobina che porta il suo nome.'],
  ['os-4jeqpia3nm', 'cinema', 'Tom Hanks', 'Cinema', 'Era il naufrago di «Cast Away». Vinse due Oscar consecutivi per «Philadelphia» e «Forrest Gump».'],
  ['os-ml6kfv7mms', 'cinema', 'Sylvester Stallone', 'Cinema', 'Ha scritto e interpretato «Rocky» e ha portato sullo schermo John Rambo. In «Creed» torna sul ring come allenatore.'],
  ['os-krt6ewsbiz', 'cinema', 'Tom Cruise', 'Cinema', 'È il pilota Maverick in «Top Gun» e l’agente Ethan Hunt in «Mission: Impossible». In «Jerry Maguire» interpreta un procuratore sportivo.'],
  ['os-qat3uoddxv', 'cinema', 'Leonardo DiCaprio', 'Cinema', 'Era Jack in «Titanic». Ha recitato in «Inception» e vinto l’Oscar per «Revenant – Redivivo».'],
  ['os-dmew9cyn73', 'cinema', 'Alvaro Vitali', 'Cinema', 'È diventato famoso con le commedie di Pierino. Prima dei banchi di scuola recitò per Federico Fellini in «Satyricon», «I clowns» e «Roma».', 'png'],
  ['os-9hdp4hfakn', 'pop', 'Freddie Mercury', 'Rock', 'Voce dei Queen, qui al Live Aid del 1985. Scrisse «Bohemian Rhapsody», «Somebody to Love» e «Don’t Stop Me Now».'],
  ['os-ocau35uqbf', 'pop', 'Michael Jackson', 'Pop', 'Ha reso celebre il moonwalk. Tra i suoi successi ci sono «Thriller», «Billie Jean» e «Beat It».'],
  ['os-h5ksasgj8k', 'pop', 'Madonna', 'Pop', 'Ha portato in classifica «Like a Virgin», «La Isla Bonita» e «Vogue». Al cinema ha interpretato Evita Perón.'],
  ['os-xizt9vsa0u', 'pop', 'Shakira', 'Pop latino', 'Cantautrice colombiana di «Whenever, Wherever» e «Hips Don’t Lie». Ha cantato «Waka Waka» per i Mondiali del 2010.'],
  ['os-uj6hdhmblx', 'pop', 'Rihanna', 'Pop', 'Nata alle Barbados, ha portato in classifica «Umbrella», «Diamonds» e «We Found Love», quest’ultima con Calvin Harris.', 'png'],
  ['os-ichlxu36rk', 'animals', 'Panda rosso', 'Alta montagna', 'Usa la lunga coda per stare in equilibrio sui rami e per avvolgersi quando fa freddo.'],
  ['os-z5i6fersh1', 'animals', 'Giraffa', 'Savana', 'Ha un collo lunghissimo, ma ha sette vertebre cervicali, proprio come noi.'],
  ['os-0j84lve6xo', 'animals', 'Koala', 'Australia', 'È un marsupiale. Il piccolo cresce nel marsupio e l’adulto si nutre soprattutto di foglie di eucalipto.'],
  ['os-20kgq63a4h', 'animals', 'Camaleonte', 'Rettili', 'Può muovere gli occhi in direzioni diverse. Per catturare le prede scatta con la lingua.'],
  ['os-i2qk0ww4eh', 'animals', 'Suricato', 'Africa australe', 'Mentre il gruppo cerca cibo, un suricato può fare la sentinella e dare l’allarme se avvista un predatore.'],
].map(([file, group, a, tag, fact, ext = 'jpg']) => ({ file, group, a, tag, fact, ext }))

const byFile = new Map(portraits.map((x) => [x.file, x]))
module.exports = { categories, portraits, byFile }
