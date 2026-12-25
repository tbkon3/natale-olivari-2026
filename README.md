# Olivari Show! 🎄

Gioco di Natale per tutta la famiglia. La TV mostra le domande, i giocatori rispondono dal telefono e il conduttore gestisce turni e punteggi dalla regia. La scaletta **Natale Olivari** dura circa mezz’ora.

## Avvio rapido

1. Sul PC con **Node.js 22.20 o successivo** scarica ed estrai il progetto. Librerie, font, immagini e musica sono inclusi.
2. Su Windows fai doppio clic su **AVVIA.bat**. In alternativa esegui `node server.js` dalla cartella del progetto. Lascia aperta la finestra del server.
3. Apri la [regia sul PC](http://127.0.0.1:3000/admin) e inserisci il PIN indicato nella finestra di avvio.
4. Collega TV e telefoni alla rete di casa. Sulla TV apri l’indirizzo indicato accanto a **TV**, inclusi la porta e il percorso `/tv`. Scegli **Attiva audio** per sentire gli effetti e il sottofondo. Con **♫** regoli la musica.
5. Inquadra il QR della TV con i telefoni. Quando tutti hanno scelto nome e avatar, premi **Inizia lo show**.

Se il browser della TV resta fermo all’avvio, prova il percorso `/tv-base`. Questa versione è più leggera e senza audio.

## Foto e giochi

Il catalogo comprende 260 quiz e 44 domande numeriche. Per giocare su un solo argomento, scegli **Sfida a tema** nella scaletta e, in **Di cosa parliamo?**, premi **Nessuno** e seleziona il tema. Giocherete 13 quiz, 4 vero o falso e 3 domande finali. Puoi anche combinare più temi.

In **La scaletta → Immagini da indovinare** scegli **Foto + immagini** oppure **Solo foto**. L'album contiene 49 foto di 19 persone, Giuni e Olivia. La scaletta **Natale Olivari** sorteggia una foto per ciascuno dei 21 nomi e 3 delle 36 illustrazioni. Con **Solo ritratti** giochi tutte le 49 foto, senza ripetere una foto e senza altre manche. Per i turni a voce, il primo che si prenota risponde e la regia convalida.

La [guida completa](LEGGIMI.txt) spiega anche disegni, difficoltà, penalità e turni musicali.

### Per risolvere le dispute a tavola

- Per le curiosità locali consulta la [Fiera del Perdono](https://www.comune.melegnano.mi.it/it/page/fiera-del-perdono), il [Castello Mediceo](https://www.comune.melegnano.mi.it/it/page/castello-mediceo), il [Tempio dell’Incoronata](https://www.procura.lodi.it/it/Content/Index/26012) e la [Tortionata](https://www.visitlodi.it/it/tortionata).
- Per le domande tecniche trovi approfondimenti su [saldatura ad arco sommerso](https://www.twi-global.com/technical-knowledge/faqs/faq-what-is-submerged-arc-welding), [storia di Rolex](https://www.rolex.com/it-it/about-rolex/history/1905-1919), [tecniche del judo](https://judo.ijf.org/), [documenti dei farmaci](https://www.aifa.gov.it/it/riassunto-caratteristiche-e-foglio-illustrativo) e [farmacovigilanza](https://www.ema.europa.eu/en/human-regulatory-overview/pharmacovigilance-overview).

## Dati e aggiornamenti

Il repository contiene foto di famiglia e soluzioni. Mantienilo privato e usa il gioco sulla rete domestica.

Al primo avvio il server copia `contenuti/ritratti.sqlite` in `dati/muu.sqlite`. Git ignora la cartella `dati/`, che contiene i dati locali, le partite e i file caricati dalla regia. Per un backup, ferma il server e copia tutta la cartella `dati/`. Se sposti una partita su un altro PC, ripristina la cartella prima di avviare il gioco.

## Verifiche

```sh
node test-motore.cjs
node test-occhio.cjs
```

[Collaudo](Collaudo.txt) · [Crediti e licenze](licenze/Crediti.md)
