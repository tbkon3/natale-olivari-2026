'use strict'

// Importa solo le aggiunte di questa edizione. Il registro impedisce di
// ripristinare al riavvio foto eliminate in seguito dalla regia.
const nuovi = [
  '916f2c6f-20b1-4ade-8f0f-f9f53f7e9a89',
  'b921aaba-babe-40cc-98d4-59ac24c897e6',
  '4d394726-f397-4ae1-a626-1aa0d6837a4a',
  '9523de3d-7286-4d7b-b76d-523761bc7593',
  '6f8ce41d-a4b3-4ba5-9796-e0dae639e48f',
  '9b701683-4f38-428e-af86-3589bead6238',
  '79ddd215-2adb-4054-b7da-0c00881011f1',
  '5fa23595-67b4-4fae-bf1f-0b210de3a5fa',
  'a5ec89c3-42d0-414e-bb8b-c936ab69e4cd',
  'c5490134-6f4d-497d-94ac-8d63676d3bd7',
  '4d296463-101d-4c10-8b25-e53859a59248',
  'ea8b7ba4-9ff6-492d-9397-f6aa51d48851',
]
// Sostituisci solo i due ritagli distribuiti in precedenza, senza
// ripristinare foto cancellate o sovrascrivere modifiche della regia.
const ritagli = new Map([
  ['c462d83d-4ebc-4318-8ba6-1e31d425ec56', '5995f0fba210481503f0db539459a88965a26afdcc666f8c05051218d918bfdc'],
  ['4e16b1c4-f6ba-4035-93ea-d0e2ae7de5db', '1cb223855c8ecea0d6c649f5f3898f955dc19dbfa6d9f8769bc12d20de0971c4'],
])

function importaNuovi(db) {
  db.exec('CREATE TABLE IF NOT EXISTS ritratti_importati (id TEXT PRIMARY KEY)')
  const fatto = db.prepare('SELECT 1 FROM ritratti_importati WHERE id=?')
  const mancanti = [...nuovi, ...ritagli.keys()].filter(id => !fatto.get(id))
  if (!mancanti.length) return
  const { DatabaseSync } = require('node:sqlite')
  const { createHash } = require('node:crypto')
  const archivio = new DatabaseSync(require('node:path').join(__dirname, 'contenuti/ritratti.sqlite'), { readOnly: true })
  try {
    const leggi = archivio.prepare("SELECT a,bytes FROM media WHERE kind='photo' AND id=?")
    const leggiLocale = db.prepare("SELECT bytes FROM media WHERE kind='photo' AND id=?")
    const correggi = db.prepare("UPDATE media SET bytes=? WHERE kind='photo' AND id=?")
    const presente = db.prepare("SELECT 1 FROM media WHERE id=? OR (kind='photo' AND bytes=?)")
    const aggiungi = db.prepare("INSERT INTO media(id,kind,a,bytes) VALUES(?,'photo',?,?)")
    const registra = db.prepare('INSERT OR IGNORE INTO ritratti_importati VALUES(?)')
    db.exec('BEGIN IMMEDIATE')
    for (const id of mancanti) {
      if (fatto.get(id)) continue
      const foto = leggi.get(id)
      if (!foto) continue
      if (ritagli.has(id)) {
        const locale = leggiLocale.get(id)
        if (locale?.bytes && createHash('sha256').update(locale.bytes).digest('hex') === ritagli.get(id)) {
          correggi.run(foto.bytes, id)
        }
      } else if (!presente.get(id, foto.bytes)) aggiungi.run(id, foto.a, foto.bytes)
      registra.run(id)
    }
    db.exec('COMMIT')
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  } finally {
    archivio.close()
  }
}

// Mantiene l'identificativo del ritratto nelle installazioni con un archivio già esistente.
module.exports = function aggiornaRitratti(db) {
  importaNuovi(db)
  const id = '97b31c5f-0102-4363-9d92-136bac4ccfef'
  const prima = 'Zia Mariuccia', dopo = 'Zia Valeria'
  const update = db.prepare("UPDATE media SET a=? WHERE kind='photo' AND id=? AND a=?")
  if (!db.prepare("SELECT 1 FROM media WHERE id=? AND kind='photo' AND a=?").get(id, prima)) return
  db.exec('BEGIN IMMEDIATE')
  try {
    if (update.run(dopo, id, prima).changes &&
        db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='state'").get()) {
      const row = db.prepare('SELECT game FROM state WHERE id=1').get()
      if (row?.game) {
        const g = JSON.parse(row.game)
        let changed = false
        for (const card of [...(g.deck || []), g.card]) {
          if (card?.k !== 'photo' || card.file !== id || card.a !== prima) continue
          card.a = dopo
          if (card === g.card && g.outcome?.a === prima) g.outcome.a = dopo
          changed = true
        }
        if (changed) db.prepare('UPDATE state SET game=? WHERE id=1').run(JSON.stringify(g))
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
