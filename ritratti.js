'use strict'

// Mantiene l'identificativo del ritratto nelle installazioni con un archivio già esistente.
module.exports = function aggiornaRitratti(db) {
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
