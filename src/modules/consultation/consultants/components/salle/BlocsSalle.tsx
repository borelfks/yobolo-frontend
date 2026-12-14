import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FileText, Send } from 'lucide-react'
import { data, useCollection } from '@/data'
import { PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte, RendezVous } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

/** Une personne dans la salle : sa photo (ou sa silhouette selon sa civilité) sur fond sombre, son nom, son micro coupé. */
export function TuileSalle({ nom, photo, civilite, sousTitre, muet, grande }: { nom: string; photo?: string; civilite?: string; sousTitre?: string; muet?: boolean; grande?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  return (
    <div className={cn('relative grid place-items-center overflow-hidden rounded-lg bg-foreground', grande ? 'min-h-[260px] sm:min-h-[380px]' : 'min-h-[120px] sm:min-h-[160px]')}>
      <PhotoConsultant src={photo} nom={nom} civilite={civilite} className={grande ? 'size-28 text-titre' : 'size-16 text-xl'} />
      <span className="absolute bottom-2.5 left-2.5 flex max-w-[calc(100%-20px)] flex-col rounded-md bg-noir/70 px-2.5 py-1 text-primary-foreground">
        <b className="truncate text-sm">{nom}</b>
        {(sousTitre || muet) && <span className="truncate text-xs">{[sousTitre, muet && t('microCoupe')].filter(Boolean).join(' · ')}</span>}
      </span>
    </div>
  )
}

/** Une conversation et ses documents partagés, gardés avec le rendez-vous (salle) ou la mission. `ouvert` : on peut encore écrire. */
export function Conversation({ fil, ouvert, moi, nomMoi }: { fil: { rendezVousId: string } | { missionId: string }; ouvert: boolean; moi: Compte; nomMoi: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const messages = useCollection('messagesConsultation')
    .filter((m) => ('missionId' in fil ? m.missionId === fil.missionId : m.rendezVousId === fil.rendezVousId))
    .sort((a, b) => a.le.localeCompare(b.le))
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const envoyer = async (piece?: File) => {
    if (!piece && !texte.trim()) return
    if (piece && piece.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('tropLourd'))
    setEnvoi(true)
    try {
      const joint = piece ? await joindreFichier(piece) : undefined
      await data.create('messagesConsultation', { ...fil, auteurCompteId: moi.id, auteurNom: nomMoi, texte: piece ? '' : texte.trim(), piece: joint && piece ? { nom: piece.name, fichierId: joint.id } : undefined, le: new Date().toISOString() }, 'msg')
      if (!piece) setTexte('')
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  const pieces = messages.filter((m) => m.piece)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <ol aria-label={t('conversation')} className="flex max-h-[360px] min-h-[160px] flex-1 flex-col gap-2 overflow-y-auto">
        {messages.length === 0 && <li className="text-sm text-muted-foreground">{t('aucunMessage')}</li>}
        {messages.map((m) => {
          const mien = m.auteurCompteId === moi.id
          return (
            <li key={m.id} className={cn('flex max-w-[85%] flex-col gap-0.5 rounded-lg px-3 py-2 text-sm', mien ? 'self-end bg-primary-soft text-foreground' : 'self-start bg-muted text-foreground')}>
              <span className="text-xs font-semibold text-muted-foreground">
                {mien ? t('vous') : m.auteurNom} · {formaterDate(m.le, 'heure')}
              </span>
              {m.piece ? (
                <span className="flex items-center gap-1.5 font-semibold">
                  <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{t('documentPartage', { nom: m.piece.nom })}</span>
                </span>
              ) : (
                <span className="whitespace-pre-line [overflow-wrap:anywhere]">{m.texte}</span>
              )}
            </li>
          )
        })}
      </ol>
      {ouvert && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void envoyer()
          }}
        >
          <Textarea aria-label={t('ecrire')} placeholder={t('ecrire')} rows={2} maxLength={1000} value={texte} onChange={(e) => setTexte(e.target.value)} className="min-h-0 flex-1" />
          <Button type="submit" size="icon" aria-label={t('envoyer')} loading={envoi}>
            <Send />
          </Button>
        </form>
      )}
      <div className="flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <b className="text-sm text-foreground">{t('documents', { count: pieces.length })}</b>
          {ouvert && <BoutonFichier label={t('partager')} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onFichier={(f) => void envoyer(f)} />}
        </div>
        {pieces.map((m) => (
          <RangeePiece key={m.id} titre={m.piece!.nom} detail={m.auteurNom} fichierId={m.piece!.fichierId} />
        ))}
      </div>
    </div>
  )
}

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
