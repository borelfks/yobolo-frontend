import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { RendezVous } from '@/shared/types'

/* La salle elle-même (tuiles, conversation, accueil, appel) est commune : `shared/blocs/Salle.tsx`. */

/** Les notes privées du consultant sur ce rendez-vous (lui seul les voit). */
export function NotesSalle({ r }: { r: RendezVous }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const [notes, setNotes] = useState(r.notes ?? '')
  const [envoi, setEnvoi] = useState(false)
  const enregistrer = async () => {
    setEnvoi(true)
    try {
      await data.update('rendezVous', r.id, { notes: notes.trim() })
      toast.success(t('notesEnregistrees'))
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">{t('notesAide')}</p>
      <Textarea aria-label={t('notes')} rows={8} maxLength={3000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Button size="md" className="self-end" disabled={notes.trim() === (r.notes ?? '')} loading={envoi} onClick={() => void enregistrer()}>
        {t('enregistrerNotes')}
      </Button>
    </div>
  )
}
