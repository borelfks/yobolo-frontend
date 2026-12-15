import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { AccueilSalle, AppelSalle, Conversation } from '@/shared/blocs/Salle'
import { SkeletonCard, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { bureauOuvert, terminerEntretien } from '@/shared/utils/entretiens'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Le Bureau privé d'un entretien en ligne (images du client) : la salle de
 * YIBOLO, simulée comme la salle de consultation (un seul code), pour le
 * candidat et l'entreprise seulement ; elle s'ouvre le jour de l'entretien
 * confirmé. Accueil (micro, caméra), puis l'appel et les échanges ;
 * l'entreprise termine l'entretien et écrit son compte rendu.
 */
export function BureauPrive() {
  return (
    <div className="mx-auto flex w-full max-w-pro flex-col gap-3 px-0 pb-6 sm:px-4 sm:pt-4">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonCard />
          </SkeletonZone>
        }
      >
        <Bureau />
      </ChargementDonnees>
    </div>
  )
}

function Bureau() {
  const { t } = useTranslation('candidat', { keyPrefix: 'bureau' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const { account } = useSession()
  const e = useCollection('entretiens').find((x) => x.id === id)
  const entreprise = useCollection('entreprises').find((x) => x.id === e?.entrepriseId)
  const offre = useCollection('offres').find((x) => x.id === e?.offreId)
  const candidat = useCollection('comptes').find((x) => x.id === e?.compteId)
  const [maintenant] = useState(() => new Date())
  const [dedans, setDedans] = useState(false)
  const [micro, setMicro] = useState(true)
  const [camera, setCamera] = useState(true)
  if (!e || !entreprise || !account) return <MessagePage type="404" />
  const estEntreprise = account.entrepriseId === e.entrepriseId
  if (!estEntreprise && account.id !== e.compteId) return <MessagePage type="acces" />
  const retour = estEntreprise ? ROUTES.entreprise.entretien(e.id) : ROUTES.candidatures
  const libelleRetour = estEntreprise ? t('retourEntreprise') : t('retourCandidat')
  const titre = t('titre', { offre: offre?.titre ?? '' })

  if (!bureauOuvert(e, maintenant))
    return (
      <Carte className="gap-3 p-5">
        <TitreCarte>{titre}</TitreCarte>
        <Encadre ton="attention">{e.statut === 'termine' ? t('termine') : e.statut === 'annule' ? t('annule') : e.format !== 'enLigne' ? t('presentiel') : tc('emploi.entretiens.bureauAide')}</Encadre>
        <Button asChild variant="secondary" className="self-start">
          <Lien to={retour}>{libelleRetour}</Lien>
        </Button>
      </Carte>
    )

  const moi = estEntreprise ? { nom: entreprise.nom, photo: entreprise.logo } : { nom: e.candidatNom, photo: account.avatar || undefined, civilite: account.civilite }
  const autre = estEntreprise ? { nom: e.candidatNom, photo: candidat?.avatar || undefined, civilite: candidat?.civilite, sousTitre: offre?.titre } : { nom: entreprise.nom, photo: entreprise.logo, sousTitre: offre?.titre }
  const reglages = { micro, camera, setMicro, setCamera }
  if (!dedans) return <AccueilSalle titre={titre} sousTitre={t('avec', { nom: autre.nom })} moi={moi} reglages={reglages} info={t('quand', { quand: formaterDate(e.quand, 'dateHeure'), relatif: dateRelative(e.quand, { semaine: false }) })} onEntrer={() => setDedans(true)} retour={{ vers: retour, libelle: libelleRetour }} />

  const terminer = async () => {
    try {
      await terminerEntretien(e)
      toast.success(t('termineToast'))
      void navigate({ href: ROUTES.entreprise.entretien(e.id) })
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
      moi={moi}
      reglages={reglages}
      retour={retour}
      terminer={estEntreprise ? { libelle: t('terminer'), onClick: () => void terminer() } : undefined}
      panneau={
        <>
          <TitreCarte niveau={3}>{tc('salle.conversation')}</TitreCarte>
          <Conversation fil={{ entretienId: e.id }} ouvert moi={account} nomMoi={moi.nom} />
        </>
      }
    />
  )
}
