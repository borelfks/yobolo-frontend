import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { BadgeRendezVous } from '@/shared/blocs/BadgesConsultation'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, Expert } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { lienAgenda, type ElementAgenda } from '@/modules/consultation/espace-consultant/espaceAgenda'
import { formaterDate } from '@/shared/utils/dates'
import { refuserDemande } from '@/shared/utils/rendezVous'

/** Une ligne de l'agenda : l'heure, le client, le titre, le mode, le statut ; elle ouvre le rendez-vous (ou les sessions d'une formation). */
export function LigneRdv({ r, avecJour = false }: { r: ElementAgenda; avecJour?: boolean }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const { t: tc } = useTranslation()
  const { duree } = useTextesService()
  return (
    <li className="border-t border-border first:border-t-0">
      <Lien to={lienAgenda(r)} className="flex flex-wrap items-center gap-3 py-3 hover:bg-row-hover sm:flex-nowrap">
        <span className="flex w-[92px] flex-none flex-col">
          <b className="text-base text-foreground">{formaterDate(r.quand, 'heure')}</b>
          <span className="text-xs text-muted-foreground">{avecJour ? formaterDate(r.quand, 'jourMois') : duree(r.duree)}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-sm break-words text-foreground">{r.titre}</b>
          <span className="text-meta text-muted-foreground">
            {r.session ? t('sessionPlaces', { n: r.session.prises, places: r.session.places }) : `${r.clientNom} · ${tc(`consultation.typesClient.${r.clientType}`)}`}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge variant="gray">{tc(`consultation.modesCourts.${r.mode}`)}</Badge>
          {r.session ? <Badge variant="violet">{t('session')}</Badge> : <BadgeRendezVous statut={r.statut} />}
        </span>
      </Lien>
    </li>
  )
}

/** Refuser une demande, avec un motif transmis au client. */
export function FenetreRefuser({ d, moi, ouverte, onFermer }: { d: DemandeConsultation; moi: Expert; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes.refuser' })
  const { t: tc } = useTranslation()
  const [motif, setMotif] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreur = essai && motif.trim().length < 5 ? t('erreur') : undefined
  const envoyer = async () => {
    setEssai(true)
    if (motif.trim().length < 5) return
    setEnvoi(true)
    try {
      await refuserDemande(d, moi, motif)
      toast(t('fait'))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={`${d.clientNom} · ${d.objet}`}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void envoyer()}>
            {t('valider')}
          </Button>
        </>
      }
    >
      <Champ id="ref-motif" label={t('motif')} requis aide={t('aide')} erreur={erreur}>
        <Textarea id="ref-motif" rows={3} maxLength={300} value={motif} onChange={(e) => setMotif(e.target.value)} aria-invalid={!!erreur || undefined} />
      </Champ>
    </Fenetre>
  )
}
