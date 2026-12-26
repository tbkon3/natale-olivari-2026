# Olivari Show! 🎄

Gioco di Natale per tutta la famiglia. La TV mostra le domande, i giocatori rispondono dal telefono e il conduttore gestisce turni e punteggi dalla regia. La scaletta **Natale Olivari** propone 60 turni misti, circa 39 minuti di timer. La prima partita con memoria vuota comprende tutte le 16 curiosità, 8 quiz ordinari inclusi i 2 finali, 21 foto, 5 immagini, 4 disegni, 3 stime e 3 votazioni. Con **Sempre nuove** i quiz ordinari sostituiscono le curiosità già mostrate. Per riproporle scegli **Includi anche quelle già viste**.

## Avvio rapido

1. Sul PC con **Node.js 22.20 o successivo** scarica ed estrai il progetto. Librerie, font, immagini e musica sono inclusi.
2. Su Windows fai doppio clic su **AVVIA.bat**. In alternativa esegui `node server.js` dalla cartella del progetto. Lascia aperta la finestra del server.
3. Apri la [regia sul PC](http://127.0.0.1:3000/admin) e inserisci il PIN indicato nella finestra di avvio.
4. Collega TV e telefoni alla rete di casa. Sulla TV apri l’indirizzo indicato accanto a **TV**, inclusi la porta e il percorso `/tv`. Scegli **Attiva audio** per sentire gli effetti e il sottofondo. Con **♫** regoli la musica.
5. Inquadra il QR della TV con i telefoni. Quando tutti hanno scelto nome e avatar, premi **Inizia lo show**.

Se il browser della TV resta fermo all’avvio, prova il percorso `/tv-base`. Questa versione è più leggera e senza audio.

## Memoria delle partite

Apri **Memoria delle partite** in alto nella regia. Le preferenze si salvano sul PC e valgono dalla prossima partita, anche dopo un riavvio.

- **Sempre nuove** è la scelta iniziale. Il gioco dà precedenza ai contenuti mai mostrati nei gruppi selezionati. Quando finiscono, riparte da quelli visti meno di recente.
- **Evita le ultime partite** esclude i contenuti di un numero di partite a scelta, da 1 a 100. Contano anche le partite interrotte dopo aver mostrato un contenuto.
- **Casuale libero** continua a registrare quello che esce e ignora i vincoli delle partite precedenti.

Il recupero è automatico. Se attivi **Chiedi prima**, la regia avvisa prima del via quando la scaletta richiede ripetizioni. Puoi confermare oppure cambiare la selezione. **Inediti** indica quanti contenuti risultano mai mostrati sul totale. **Disponibili** indica quanti ne puoi usare senza recuperi nella modalità scelta.

La memoria registra i turni effettivamente mostrati, anche senza punti. Le domande restano le stesse attraverso quiz, vero o falso, finale e cambi di difficoltà. Le griglie casuali di memoria sono escluse. Al primo aggiornamento vengono recuperati i turni documentati dai punti nell’ultima scaletta ancora salvata. Lo storico precedente conserva le classifiche, senza l’elenco dei contenuti.

Tra due partite puoi usare **Azzera memoria**. Le classifiche, i file e le impostazioni restano salvati in `dati/muu.sqlite`.

## Foto e giochi

Il catalogo comprende 260 quiz e 44 domande numeriche. Per giocare su un solo argomento, scegli **Sfida a tema** nella scaletta e, in **Di cosa parliamo?**, premi **Nessuno** e seleziona il tema. Giocherete 13 quiz, 4 vero o falso e 3 domande finali. Puoi anche combinare più temi.

**Curiosità di Natale** contiene le tre domande sui Saturnali, i rami sempreverdi e Newton. **Miti alla prova** include anche i misteri religiosi, l’astrologia, le bollicine, le fatture elettroniche, la gravità a bordo della ISS e l’euro digitale, per un totale di 16 domande. La regia può scegliere i gruppi in **Di cosa parliamo? → Curiosità e miti**. La spiegazione e la firma compaiono solo alla soluzione. [Fonti e approfondimenti](licenze/Curiosita.md).

In **La scaletta → Immagini da indovinare** scegli **Foto + immagini** oppure **Solo foto**. La scaletta **Natale Olivari** sorteggia 21 foto e 5 immagini dalle categorie abilitate. A parità di precedenza alterna i familiari. Con **Solo ritratti** giochi tutte le 60 foto di famiglia, distribuite su 30 nomi. Il primo che si prenota risponde a voce e la regia convalida.

Al primo avvio dopo l’aggiornamento il gioco aggiunge i cinque nuovi ritratti all’archivio locale. La memoria, le classifiche e la partita in corso restano intatte. Le nuove immagini entrano nel sorteggio dalla prossima partita.

La scaletta **Famosi e animali** include 20 fotografie e ritratti, con una curiosità alla soluzione. Puoi scegliere le categorie e aggiungere anche le 36 illustrazioni. Le immagini sono incluse nel gioco e funzionano offline. Vedi [autori e licenze](licenze/Riconoscimento.md).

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
