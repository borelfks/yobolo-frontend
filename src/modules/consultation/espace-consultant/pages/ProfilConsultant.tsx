import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { Eye } from 'lucide-react'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { ApercuProfil, BandeauProfil } from '@/modules/consultation/espace-consultant/components/profil/ApercuProfil'
import { DocumentsProfil } from '@/modules/consultation/espace-consultant/components/profil/DocumentsProfil'
import { ExperiencesProfil } from '@/modules/consultation/espace-consultant/components/profil/ExperiencesProfil'
import { ExpertisesProfil } from '@/modules/consultation/espace-consultant/components/profil/ExpertisesProfil'
import { InfosProfil } from '@/modules/consultation/espace-consultant/components/profil/InfosProfil'
import { RealisationsProfil } from '@/modules/consultation/espace-consultant/components/profil/RealisationsProfil'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

const ONGLETS = ['informations', 'expertises', 'experiences', 'realisations', 'documents'] as const

/**
 * « Mon profil » (image du client) : le bandeau (photo, vérification, note,
 * consultations réalisées, satisfaction, « Disponible pour »), puis six onglets
 * dans l'adresse : Aperçu, Informations, Expertises (vérifiées par YIBOLO),
 * Expériences, Réalisations, Documents (vus par YIBOLO seulement).
 */
export function ProfilConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} onglets />}>
      <Profil />
    </ChargementDonnees>
  )
}

function Profil() {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil' })
  const { t: tr } = useTranslation('consultant')
  const { tab } = useParams({ strict: false }) as { tab?: string }
  const onglet = ONGLETS.find((o) => o === tab) ?? 'apercu'
  const moi = useMoiConsultant()
  if (!moi) return <MessagePage type="404" />
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button asChild variant="secondary">
            <Lien to={ROUTES.consultant(moi.id)}>
              <Eye aria-hidden /> {tr('tableau.voirPage')}
            </Lien>
          </Button>
        }
        milieu={<BandeauProfil moi={moi} />}
        onglets={[
          { label: t('onglets.apercu'), to: ROUTES.espaceConsultant.profil() },
          ...ONGLETS.map((o) => ({ label: t(`onglets.${o === 'informations' ? 'infos' : o}`), to: ROUTES.espaceConsultant.profil(o) })),
        ]}
      />
      {onglet === 'apercu' && <ApercuProfil moi={moi} />}
      {onglet === 'informations' && <InfosProfil key={moi.id} moi={moi} />}
      {onglet === 'expertises' && <ExpertisesProfil expertId={moi.id} />}
      {onglet === 'experiences' && <ExperiencesProfil expertId={moi.id} />}
      {onglet === 'realisations' && <RealisationsProfil expertId={moi.id} />}
      {onglet === 'documents' && <DocumentsProfil moi={moi} />}
    </div>
  )
}
