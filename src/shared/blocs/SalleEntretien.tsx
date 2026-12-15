import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { TitreCarte } from '@/shared/blocs/Fiche'
import { AccueilSalle, AppelSalle, Conversation } from '@/shared/blocs/Salle'
import type { Compte, Entretien } from '@/shared/types'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { terminerEntretien } from '@/shared/utils/entretiens'

/**
 * Un entretien en ligne qu'on rejoint depuis sa page (« pas besoin de bureau,
 * il rejoint juste », 2026-12-15) : l'accueil (micro, caméra), puis l'appel et
 * les échanges, sur la salle commune (simulée comme la salle de consultation).
 * L'entreprise le termine ; « Quitter » revient à la page de l'entretien.
 */
export function SalleEntretien({ e, moi, estEntreprise, onQuitter }: { e: Entretien; moi: Compte; estEntreprise: boolean; onQuitter: () => void }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle.entretien' })
  const { t: tc } = useTranslation()
  const entreprise = useCollection('entreprises').find((x) => x.id === e.entrepriseId)
  const offre = useCollection('offres').find((x) => x.id === e.offreId)
  const candidat = useCollection('comptes').find((x) => x.id === e.compteId)
  const [dedans, setDedans] = useState(false)
  const [micro, setMicro] = useState(true)
  const [camera, setCamera] = useState(true)
  if (!entreprise) return null
  const titre = t('titre', { offre: offre?.titre ?? '' })
  const reglages = { micro, camera, setMicro, setCamera }
  const lui = estEntreprise ? { nom: entreprise.nom, photo: entreprise.logo } : { nom: e.candidatNom, photo: moi.avatar || undefined, civilite: moi.civilite }
  const autre = estEntreprise ? { nom: e.candidatNom, photo: candidat?.avatar || undefined, civilite: candidat?.civilite, sousTitre: offre?.titre } : { nom: entreprise.nom, photo: entreprise.logo, sousTitre: offre?.titre }
  if (!dedans) return <AccueilSalle titre={titre} sousTitre={t('avec', { nom: autre.nom })} moi={lui} reglages={reglages} info={t('quand', { quand: formaterDate(e.quand, 'dateHeure'), relatif: dateRelative(e.quand, { semaine: false }) })} onEntrer={() => setDedans(true)} retour={{ onClick: onQuitter, libelle: t('retour') }} />
  const terminer = async () => {
    try {
      await terminerEntretien(e)
      toast.success(t('termine'))
      onQuitter()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  return (
    <AppelSalle
      titre={titre}
      quand={t('prevu', { quand: formaterDate(e.quand, 'dateHeure') })}
      autre={autre}
      moi={lui}
      reglages={reglages}
      retour={onQuitter}
      terminer={estEntreprise ? { libelle: t('terminer'), onClick: () => void terminer() } : undefined}
      panneau={
        <>
          <TitreCarte niveau={3}>{tc('salle.conversation')}</TitreCarte>
          <Conversation fil={{ entretienId: e.id }} ouvert moi={moi} nomMoi={lui.nom} />
        </>
      }
    />
  )
}
