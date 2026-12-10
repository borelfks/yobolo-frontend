import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FileText, Plus } from 'lucide-react'
import { data, useCollection } from '@/data'
import { BadgeVerification, ConfirmerRetrait } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { ExpertiseConsultant } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/** Mon profil › Expertises : chacune avec sa vérification par YIBOLO (et le motif d'un refus), ses compétences et ses justificatifs ; ajouter, retirer. */
export function ExpertisesProfil({ expertId }: { expertId: string }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.expertises' })
  const { t: tr } = useTranslation('consultant')
  const { t: tc } = useTranslation()
  const expertises = useCollection('expertisesConsultant')
    .filter((e) => e.expertId === expertId)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const domaines = useCollection('domainesExpertise')
  const [aRetirer, setARetirer] = useState<ExpertiseConsultant | null>(null)
  const retirer = async (e: ExpertiseConsultant) => {
    setARetirer(null)
    try {
      await data.remove('expertisesConsultant', e.id)
      toast.success(t('retiree'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  return (
    <CartePro
      titre={t('titre')}
      description={t('description')}
      action={
        <Button asChild size="md">
          <Lien to={ROUTES.espaceConsultant.nouvelleExpertise}>
            <Plus aria-hidden /> {t('ajouter')}
          </Lien>
        </Button>
      }
    >
      {expertises.length === 0 ? (
        <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('vide')}</p>
      ) : (
        expertises.map((e) => (
          <article key={e.id} className="flex flex-col gap-1.5 border-t border-border py-3.5">
            <span className="flex flex-wrap items-center gap-2">
              <b className="text-base break-words text-foreground">{e.titre}</b>
              <BadgeVerification statut={e.statut} />
            </span>
            <span className="text-meta text-muted-foreground">{[domaines.find((d) => d.id === e.domaine)?.nom, tc(`consultation.niveaux.${e.niveau}`), t('annees', { count: e.annees })].filter(Boolean).join(' · ')}</span>
            <p className="text-sm break-words text-foreground-soft">{e.description}</p>
            {e.statut === 'Refusée' && e.motif && <p className="text-sm font-semibold text-destructive">{t('motif', { motif: e.motif })}</p>}
            <ul className="flex flex-wrap gap-1.5">
              {e.competences.map((k) => (
                <li key={k}>
                  <Badge variant="gray">{k}</Badge>
                </li>
              ))}
            </ul>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-primary">
                {e.justificatifs.map((j) => (
                  <span key={j.nom} className="inline-flex items-center gap-1.5 break-all">
                    <FileText className="size-4 shrink-0" aria-hidden />
                    {j.nom}
                  </span>
                ))}
              </span>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setARetirer(e)}>
                {t('retirer')}
              </Button>
            </span>
          </article>
        ))
      )}
      <ConfirmerRetrait
        ouverte={!!aRetirer}
        titre={t('retirerTitre')}
        texte={t('retirerTexte', { titre: aRetirer?.titre ?? '' })}
        garder={tr('garder')}
        retirer={t('retirer')}
        onFermer={() => setARetirer(null)}
        onConfirmer={() => aRetirer && void retirer(aRetirer)}
      />
    </CartePro>
  )
}
