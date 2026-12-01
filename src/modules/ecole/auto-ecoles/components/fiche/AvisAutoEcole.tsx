import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAvisAutoEcole, useRepartitionAutoEcole } from '@/data/hooks'
import { ArticleAvis, AucunAvis, EnteteListeAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { ActionsAvis, FenetreSignalement } from '@/modules/ecole/avis/components/ActionsAvis'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import type { AutoEcole, AvisAutoEcole as Avis } from '@/shared/types'
import { Carte } from '@/modules/ecole/etablissements/components/Bases'
import { MenuTri } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { quandAvis } from '@/modules/ecole/avis/avisDates'

type Tri = 'recents' | 'mieuxNotes'

/**
 * Onglet « Avis » de la fiche d'une auto-école : résumé des notes et
 * « Donner mon avis », puis les avis des apprenants, triés. Chaque avis :
 * Utile (compté dans la base), Partager (lien copié), Signaler (motif,
 * enregistré dans `signalementsAvis`).
 */
export function AvisAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const avis = useAvisAutoEcole(a.id)
  const repartition = useRepartitionAutoEcole(a.id)
  const [tri, setTri] = useState<Tri>('recents')
  const [donner, setDonner] = useState(false)
  const [signaler, setSignaler] = useState<string | null>(null)
  const [signales, setSignales] = useState<string[]>([])
  const liste = [...avis].sort((x, y) => (tri === 'mieuxNotes' ? y.note - x.note : y.le.localeCompare(x.le)))
  return (
    <Carte>
      {avis.length === 0 ? (
        <AucunAvis texte={t('profile.reviews.invitation')} onDonner={() => setDonner(true)} />
      ) : (
        <>
          <ResumeAvis note={a.note} nombre={t('profile.reviews.basedOn', { count: avis.length })} repartition={repartition} onDonner={() => setDonner(true)} />
          <EnteteListeAvis
            titre={t('profile.reviews.title', { count: avis.length })}
            tri={
              <MenuTri<Tri>
                libelle={t('profile.reviews.trier')}
                valeur={tri}
                onChange={setTri}
                options={[
                  { valeur: 'recents', libelle: t('profile.reviews.mostRecent') },
                  { valeur: 'mieuxNotes', libelle: t('profile.reviews.bestRated') },
                ]}
              />
            }
          />
          {liste.map((r) => (
            <LigneAvis key={r.id} r={r} nom={a.nom} signale={signales.includes(r.id)} onSignaler={() => setSignaler(r.id)} />
          ))}
        </>
      )}
      <ModaleAvis genre="auto-ecole" id={a.id} nom={a.nom} open={donner} onClose={() => setDonner(false)} />
      <FenetreSignalement avisId={signaler} cible="auto-ecole" onClose={() => setSignaler(null)} onSignale={(id) => setSignales((x) => [...x, id])} />
    </Carte>
  )
}

/** Un avis d'auto-école : Utile, Partager, Signaler ; puis la réponse de l'auto-école, s'il y en a une. */
function LigneAvis({ r, nom, signale, onSignaler }: { r: Avis; nom: string; signale: boolean; onSignaler: () => void }) {
  const { t } = useTranslation('driving-schools')
  return (
    <ArticleAvis
      avatar={r.avatar}
      nom={r.nom}
      meta={quandAvis(r.le)}
      note={r.note}
      texte={r.texte}
      actions={<ActionsAvis avisId={r.id} table="avisAutoEcoles" utile={r.utile ?? 0} titrePartage={nom} signale={signale} onSignaler={onSignaler} />}
    >
      {r.reponse && <ReponseAvis titre={t('profile.reviews.replyFrom')} date={r.reponse.le} texte={r.reponse.texte} />}
    </ArticleAvis>
  )
}
