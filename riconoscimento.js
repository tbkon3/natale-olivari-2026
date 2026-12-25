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
  ['os-ahfb16ppu9', 'cinema', 'Morgan Freeman', 'Cinema', 'Ha interpretato Red in «Le ali della libertà» e Dio in «Una settimana da Dio». Oscar per «Million Dollar Baby».'],
  ['os-ep6j0cpfbb', 'cinema', 'Julia Roberts', 'Cinema', 'Ha conquistato il pubblico con «Pretty Woman» e «Notting Hill». Ha vinto l’Oscar per «Erin Brockovich».'],
  ['os-qat3uoddxv', 'cinema', 'Leonardo DiCaprio', 'Cinema', 'Era Jack in «Titanic». Ha recitato in «Inception» e vinto l’Oscar per «Revenant – Redivivo».'],
  ['os-0y7ijs9bdr', 'cinema', 'Meryl Streep', 'Cinema', 'Era la temutissima Miranda ne «Il diavolo veste Prada». Ha cantato in «Mamma Mia!» e vinto tre Oscar.'],
  ['os-xdsxyj5o6t', 'pop', 'Freddie Mercury', 'Rock', 'Voce dei Queen, scrisse e cantò «Bohemian Rhapsody», «Somebody to Love» e «Don’t Stop Me Now».'],
  ['os-ocau35uqbf', 'pop', 'Michael Jackson', 'Pop', 'Ha reso celebre il moonwalk. Tra i suoi successi ci sono «Thriller», «Billie Jean» e «Beat It».'],
  ['os-h5ksasgj8k', 'pop', 'Madonna', 'Pop', 'Ha portato in classifica «Like a Virgin», «La Isla Bonita» e «Vogue». Al cinema ha interpretato Evita Perón.'],
  ['os-xizt9vsa0u', 'pop', 'Shakira', 'Pop latino', 'Cantautrice colombiana di «Whenever, Wherever» e «Hips Don’t Lie». Ha cantato «Waka Waka» per i Mondiali del 2010.'],
  ['os-lbqs0n9jlu', 'pop', 'Elton John', 'Pop rock', 'Il pianista di «Rocket Man» e «Your Song» ha composto con Tim Rice le canzoni del film «Il re leone».'],
  ['os-ichlxu36rk', 'animals', 'Panda rosso', 'Alta montagna', 'Usa la lunga coda per stare in equilibrio sui rami e per avvolgersi quando fa freddo.'],
  ['os-z5i6fersh1', 'animals', 'Giraffa', 'Savana', 'Ha un collo lunghissimo, ma ha sette vertebre cervicali, proprio come noi.'],
  ['os-0j84lve6xo', 'animals', 'Koala', 'Australia', 'È un marsupiale. Il piccolo cresce nel marsupio e l’adulto si nutre soprattutto di foglie di eucalipto.'],
  ['os-20kgq63a4h', 'animals', 'Camaleonte', 'Rettili', 'Può muovere gli occhi in direzioni diverse. Per catturare le prede scatta con la lingua.'],
  ['os-i2qk0ww4eh', 'animals', 'Suricato', 'Africa australe', 'Mentre il gruppo cerca cibo, un suricato può fare la sentinella e dare l’allarme se avvista un predatore.'],
].map(([file, group, a, tag, fact]) => ({ file, group, a, tag, fact }))

const byFile = new Map(portraits.map((x) => [x.file, x]))
module.exports = { categories, portraits, byFile }
