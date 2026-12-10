import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { useVisibles } from '@/data/hooks'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { quandAvis } from '@/modules/ecole/avis/avisDates'
import { ArticleAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { ActionsReponse, FormulaireReponse } from '@/modules/ecole/avis/components/ReponseEcole'
import { useReponseAvis } from '@/modules/ecole/avis/hooks/useReponseAvis'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import type { AvisConsultant } from '@/shared/types'
import { num } from '@/shared/utils/format'
import { dateReponse } from '@/shared/utils/dates'

/**
 * « Avis & réputation » (canevas, page 9) : sa note globale et la
 * répartition des étoiles (calculées), puis chaque avis de ses clients, avec
 * « Répondre » : la réponse paraît sous l'avis, sur sa page publique.
 */
export function ReputationConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'reputation' })
  const moi = useMoiConsultant()
  const avis = useVisibles('avisConsultants')
    .filter((a) => a.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  if (!moi) return <MessagePage type="404" />
  const note = avis.length ? Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10 : 0
  const repartition = [5, 4, 3, 2, 1].map((etoiles) => ({ etoiles, pct: avis.length ? Math.round((avis.filter((a) => a.note === etoiles).length / avis.length) * 100) : 0 }))
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      {avis.length === 0 ? (
        <EmptyState icone={Star} titre={t('vide')} texte={t('videTexte')} />
      ) : (
        <>
          <CartePro titre={t('note')} titreMasque>
            <ResumeAvis note={note} nombre={t('nombre', { count: avis.length, note: num(note) })} repartition={repartition} />
          </CartePro>
          <CartePro titre={t('tous')}>
            <div className="flex flex-col">
              {avis.map((a) => (
                <LigneAvis key={a.id} a={a} nom={moi.nom} />
              ))}
            </div>
          </CartePro>
        </>
      )}
    </div>
  )
}

/** Un avis et la réponse du consultant (Répondre, Modifier, Retirer). */
function LigneAvis({ a, nom }: { a: AvisConsultant; nom: string }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'reputation' })
  const reponse = useReponseAvis(a, 'avisConsultants', nom)
  return (
    <ArticleAvis avatar={a.avatar} nom={a.nom} meta={[a.service, quandAvis(a.le)].filter(Boolean).join(' · ')} note={a.note} texte={a.texte} actions={<ActionsReponse reponse={reponse} />}>
      {a.reponse && !reponse.ouverte && <ReponseAvis titre={t('votreReponse')} date={dateReponse(a.reponse.le)} texte={a.reponse.texte} />}
      <FormulaireReponse reponse={reponse} />
    </ArticleAvis>
  )
}
