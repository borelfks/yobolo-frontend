import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAvisAutoEcole, useRepartitionAutoEcole } from '@/data/hooks'
import { ArticleAvis, AucunAvis, EnteteListeAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { ActionsAvis, FenetreSignalement } from '@/modules/ecole/avis/components/ActionsAvis'
import { ActionsReponse, FormulaireReponse } from '@/modules/ecole/avis/components/ReponseEcole'
import { useReponseAvis } from '@/modules/ecole/avis/hooks/useReponseAvis'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import type { AutoEcole, AvisAutoEcole as Avis } from '@/shared/types'
import { Carte } from '@/modules/ecole/etablissements/components/Bases'
import { MenuTri } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { quandAvis } from '@/modules/ecole/avis/avisDates'
import { dateReponse } from '@/shared/utils/dates'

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
  const { account } = useSession()
  // Sa propre page (aperçu) : pas de « Donner mon avis » ni d'Utile / Partager / Signaler ; « Répondre » à la place.
  const maPage = account?.ecoleId === a.id
  // L'équipe YIBOLO lit les avis (administration) sans y agir.
  const lecture = account?.role === 'administrateur'
  const ouvrirAvis = maPage || lecture ? undefined : () => setDonner(true)
  const liste = [...avis].sort((x, y) => (tri === 'mieuxNotes' ? y.note - x.note : y.le.localeCompare(x.le)))
  return (
    <Carte>
      {avis.length === 0 ? (
        <AucunAvis texte={t('profile.reviews.invitation')} onDonner={ouvrirAvis} />
      ) : (
        <>
          <ResumeAvis note={a.note} nombre={t('profile.reviews.basedOn', { count: avis.length })} repartition={repartition} onDonner={ouvrirAvis} />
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
            <LigneAvis key={r.id} r={r} nom={a.nom} maPage={maPage} lecture={lecture} signale={signales.includes(r.id)} onSignaler={() => setSignaler(r.id)} />
          ))}
        </>
      )}
      <ModaleAvis genre="auto-ecole" id={a.id} nom={a.nom} open={donner} onClose={() => setDonner(false)} />
      <FenetreSignalement avisId={signaler} cible="auto-ecole" onClose={() => setSignaler(null)} onSignale={(id) => setSignales((x) => [...x, id])} />
    </Carte>
  )
}

/** Un avis d'auto-école : Utile, Partager, Signaler (Répondre pour l'auto-école sur sa page) ; puis sa réponse, s'il y en a une. */
function LigneAvis({ r, nom, maPage, lecture, signale, onSignaler }: { r: Avis; nom: string; maPage: boolean; lecture: boolean; signale: boolean; onSignaler: () => void }) {
  const { t } = useTranslation('driving-schools')
  const reponse = useReponseAvis(r, 'avisAutoEcoles', nom)
  return (
    <ArticleAvis
      avatar={r.avatar}
      nom={r.nom}
      meta={quandAvis(r.le)}
      note={r.note}
      texte={r.texte}
      actions={maPage ? <ActionsReponse reponse={reponse} /> : lecture ? null : <ActionsAvis avisId={r.id} table="avisAutoEcoles" utile={r.utile ?? 0} titrePartage={nom} signale={signale} onSignaler={onSignaler} />}
    >
      {r.reponse && !reponse.ouverte && <ReponseAvis titre={t('profile.reviews.replyFrom')} date={dateReponse(r.reponse.le)} texte={r.reponse.texte} />}
      <FormulaireReponse reponse={reponse} />
    </ArticleAvis>
  )
}
