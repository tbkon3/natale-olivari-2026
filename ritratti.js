'use strict'

// Importa solo le aggiunte di questa edizione. Il registro impedisce di
// ripristinare al riavvio foto eliminate in seguito dalla regia.
const nuovi = [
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
function importaNuovi(db) {
  db.exec('CREATE TABLE IF NOT EXISTS ritratti_importati (id TEXT PRIMARY KEY)')
  const fatto = db.prepare('SELECT 1 FROM ritratti_importati WHERE id=?')
  const mancanti = nuovi.filter(id => !fatto.get(id))
  if (!mancanti.length) return
  const { DatabaseSync } = require('node:sqlite')
  const archivio = new DatabaseSync(require('node:path').join(__dirname, 'contenuti/ritratti.sqlite'), { readOnly: true })
  try {
    const leggi = archivio.prepare("SELECT a,bytes FROM media WHERE kind='photo' AND id=?")
    const presente = db.prepare("SELECT 1 FROM media WHERE id=? OR (kind='photo' AND bytes=?)")
    const aggiungi = db.prepare("INSERT INTO media(id,kind,a,bytes) VALUES(?,'photo',?,?)")
    const registra = db.prepare('INSERT OR IGNORE INTO ritratti_importati VALUES(?)')
    db.exec('BEGIN IMMEDIATE')
    for (const id of mancanti) {
      if (fatto.get(id)) continue
      const foto = leggi.get(id)
      if (!foto) continue
      if (!presente.get(id, foto.bytes)) aggiungi.run(id, foto.a, foto.bytes)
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
