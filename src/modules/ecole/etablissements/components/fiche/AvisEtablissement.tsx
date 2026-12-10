import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAvisEtablissement, useRepartitionEtablissement } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ArticleAvis, AucunAvis, EnteteListeAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { ActionsAvis, FenetreSignalement } from '@/modules/ecole/avis/components/ActionsAvis'
import { ActionsReponse, FormulaireReponse } from '@/modules/ecole/avis/components/ReponseEcole'
import { useReponseAvis } from '@/modules/ecole/avis/hooks/useReponseAvis'
import { quandAvis } from '@/modules/ecole/avis/avisDates'
import type { AvisEtablissement as Avis, Etablissement } from '@/shared/types'
import { Carte } from '@/modules/ecole/etablissements/components/Bases'
import { MenuTri } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { dateReponse } from '@/shared/utils/dates'

type Tri = 'recents' | 'mieuxNotes'


/**
 * Onglet « Avis » de la fiche d'un établissement : résumé des notes,
 * « Donner mon avis », puis les avis, triés (sans filtre par profil, décision
 * du 2026-11-30). Sous chaque avis : Utile, Partager, Signaler (comme les
 * auto-écoles) ; l'établissement connecté répond à ses avis.
 */
export function AvisEtablissement({ e }: { e: Etablissement }) {
  const { t } = useTranslation('schools')
  const avis = useAvisEtablissement(e.id)
  const repartition = useRepartitionEtablissement(e.id)
  const { account } = useSession()
  const [tri, setTri] = useState<Tri>('recents')
  const [donner, setDonner] = useState(false)
  const [signaler, setSignaler] = useState<string | null>(null)
  const [signales, setSignales] = useState<string[]>([])
  // Sa propre page (aperçu) : pas de « Donner mon avis » ; « Répondre » reste.
  const maPage = account?.ecoleId === e.id
  // L'équipe YIBOLO lit les avis (administration) sans y agir.
  const lecture = account?.role === 'administrateur'
  const ouvrirAvis = maPage || lecture ? undefined : () => setDonner(true)
  const liste = [...avis].sort((a, b) => (tri === 'mieuxNotes' ? b.note - a.note : b.le.localeCompare(a.le)))
  return (
    <Carte>
      {avis.length === 0 ? (
        <AucunAvis texte={t('fiche.avis.invitation')} onDonner={ouvrirAvis} />
      ) : (
        <>
          <ResumeAvis note={e.note} nombre={t('fiche.avis.nombre', { count: avis.length })} repartition={repartition} onDonner={ouvrirAvis} />
          <EnteteListeAvis
            titre={t('fiche.avis.titre', { n: liste.length })}
            tri={
              <MenuTri<Tri>
                valeur={tri}
                onChange={setTri}
                options={(['recents', 'mieuxNotes'] as const).map((v) => ({ valeur: v, libelle: t(`fiche.avis.tris.${v}`) }))}
              />
            }
          />
          {liste.map((a) => (
            <LigneAvis key={a.id} a={a} ecole={e.sigle || e.nom} peutRepondre={maPage} lecture={lecture} signale={signales.includes(a.id)} onSignaler={() => setSignaler(a.id)} />
          ))}
        </>
      )}
      <ModaleAvis genre="etablissement" id={e.id} nom={e.nom} open={donner} onClose={() => setDonner(false)} />
      <FenetreSignalement avisId={signaler} cible="etablissement" onClose={() => setSignaler(null)} onSignale={(id) => setSignales((x) => [...x, id])} />
    </Carte>
  )
}

/** Un avis d'établissement : Utile, Partager, Signaler pour les visiteurs ; Répondre / Modifier / Retirer pour l'établissement sur sa page. */
function LigneAvis({ a, ecole, peutRepondre, lecture, signale, onSignaler }: { a: Avis; ecole: string; peutRepondre: boolean; lecture: boolean; signale: boolean; onSignaler: () => void }) {
  const { t } = useTranslation('schools')
  const reponse = useReponseAvis(a, 'avisEtablissements', ecole)
  return (
    <ArticleAvis
      avatar={a.avatar}
      nom={a.nom}
      meta={quandAvis(a.le)}
      note={a.note}
      texte={a.texte}
      actions={peutRepondre ? <ActionsReponse reponse={reponse} /> : lecture ? null : <ActionsAvis avisId={a.id} table="avisEtablissements" utile={a.utile ?? 0} titrePartage={ecole} signale={signale} onSignaler={onSignaler} />}
    >
      {a.reponse && !reponse.ouverte && <ReponseAvis titre={t('ecoleProfil.avis.reply.from')} date={dateReponse(a.reponse.le)} texte={a.reponse.texte} />}
      <FormulaireReponse reponse={reponse} />
    </ArticleAvis>
  )
}
