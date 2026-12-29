import { useTranslation } from 'react-i18next'
import { ArrowLeft, Bell, CircleCheck, Eye, FileText, Info, Route, Target } from 'lucide-react'
import { useCollection } from '@/data'
import type { OffreResumee } from '@/data/hooks'
import { CarteTitre, DocumentsTransmis, EtapesCandidature, ResumeCandidature } from '@/modules/emploi/candidat/components/candidature/BlocsCandidature'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import type { Candidature } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Candidature envoyée ! » : la fin du parcours « Postuler », dans l'Emploi (pas
 * dans « Mon compte » ; demande du 2026-12-28) : la transmission, le dossier
 * envoyé, les étapes à venir, que faire ensuite, « Suivre ma candidature ».
 */
export function CandidatureEnvoyee({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const entretiens = useCollection('entretiens')
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <div className="flex flex-col items-center gap-2 px-4 pt-2 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success">
          <CircleCheck className="size-9" aria-hidden />
        </span>
        <h1 className="text-titre-lg font-extrabold tracking-[-0.02em] sm:text-titre-xl">{t('envoyee.titre')}</h1>
        <p className="text-base text-foreground-soft">{t('envoyee.texte', { entreprise: o.entreprise.nom })}</p>
      </div>
      <ResumeCandidature c={c} offre={o} />
      <div className="grid gap-2 lg:grid-cols-2 lg:gap-4">
        <CarteTitre icone={FileText} titre={t('dossierTransmis')}>
          <p className="text-sm text-foreground-soft">{t('dossierTransmisTexte')}</p>
          <DocumentsTransmis c={c} />
          <Button asChild variant="outline" className="self-center">
            <Lien to={ROUTES.profilPro('soumis')}>
              <Eye aria-hidden />
              {t('consulterDossier')}
            </Lien>
          </Button>
        </CarteTitre>
        <CarteTitre icone={Route} titre={t('etapesTitre')}>
          <EtapesCandidature c={c} entretiens={entretiens} />
        </CarteTitre>
      </div>
      <Encadre ton="succes" icone={Target}>
        <b className="block">{t('ensuite.titre')}</b>
        {t('ensuite.texte')}
      </Encadre>
      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:justify-center sm:gap-3 lg:px-0">
        <Button asChild size="lg">
          <Lien to={ROUTES.candidature(c.id)}>
            <Bell aria-hidden />
            {t('suivre')}
          </Lien>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Lien to={ROUTES.emploi}>
            <ArrowLeft aria-hidden />
            {t('revenirOffres')}
          </Lien>
        </Button>
      </div>
      <Encadre ton="info" icone={Info}>
        <b>{t('aide.titre')}</b> {t('aide.texte')}
      </Encadre>
    </div>
  )
}
