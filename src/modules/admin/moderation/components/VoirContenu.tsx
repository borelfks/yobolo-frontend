import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Cible } from '@/modules/admin/moderation/moderationRegles'
import { Button } from '@/shared/shadcn/button'
import { ApercuDuContenu } from './ApercuDuContenu'
import { ApercuContenu } from './Fenetres'

/** Le titre de la fenêtre selon le contenu visé. */
const TITRE: Partial<Record<Cible['table'], 'apercu.publication' | 'apercu.avis' | 'apercu.commentaire' | 'apercu.offreTitre'>> = {
  publications: 'apercu.publication',
  avisEtablissements: 'apercu.avis',
  avisAutoEcoles: 'apercu.avis',
  commentaires: 'apercu.commentaire',
  offres: 'apercu.offreTitre',
}

/**
 * « Voir » : le bouton qui ouvre le contenu tel que le site le montre (fiche
 * d'une école, d'un consultant). L'administration n'ouvre pas les pages du
 * site : tout se lit ici.
 */
export function VoirContenu({ cible, qui }: { cible: Cible; qui: string }) {
  const { t } = useTranslation('admin-moderation')
  const [ouverte, setOuverte] = useState(false)
  return (
    <>
      <Button variant="secondary" size="sm" className="text-meta" onClick={() => setOuverte(true)}>
        {t('actions.voir')}
      </Button>
      <ApercuContenu ouverte={ouverte} onOpenChange={setOuverte} titre={t(TITRE[cible.table] ?? 'apercu.contenu')} qui={qui} pleinePage={cible.table === 'publications' ? 'publication' : cible.table === 'offres' ? 'offre' : undefined}>
        {ouverte && <ApercuDuContenu cible={cible} />}
      </ApercuContenu>
    </>
  )
}
