import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, MessageCircleMore } from 'lucide-react'
import { useAvisEtablissement, useRepartitionEtablissement } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ArticleAvis, AucunAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { ActionsAvis, FenetreSignalement } from '@/modules/ecole/avis/components/ActionsAvis'
import { ActionsReponse, FormulaireReponse } from '@/modules/ecole/avis/components/ReponseEcole'
import { useReponseAvis } from '@/modules/ecole/avis/hooks/useReponseAvis'
import { quandAvis } from '@/modules/ecole/avis/avisDates'
import { ICONES_PROFIL_AVIS, PROFILS_AVIS } from '@/modules/ecole/avis/avisProfils'
import type { AvisAutoEcole, AvisEtablissement as AvisEcole, Etablissement, ProfilAvis } from '@/shared/types'
import { Carte, RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { MenuTri } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { Button } from '@/shared/shadcn/button'
import { dateReponse } from '@/shared/utils/dates'

type Tri = 'recents' | 'mieuxNotes' | 'utiles'
/** Un avis d'établissement ou d'auto-école : le même onglet pour les deux. */
type Avis = AvisEcole | AvisAutoEcole
type Profil = ProfilAvis | 'tous'

/** Les avis montrés d'abord, puis à chaque « Voir plus d’avis ». */
const PAR_PAGE = 5

/** Onglet « Avis » de la fiche d'un établissement (voir `OngletAvis`). */
export function AvisEtablissement({ e }: { e: Etablissement }) {
  const { t } = useTranslation('schools')
  const avis = useAvisEtablissement(e.id)
  const repartition = useRepartitionEtablissement(e.id)
  return <OngletAvis genre="etablissement" id={e.id} nom={e.nom} sigle={e.sigle || e.nom} note={e.note} avis={avis} repartition={repartition} invitation={t('fiche.avis.invitation')} reponseDe={t('ecoleProfil.avis.reply.from')} />
}

/**
 * Onglet « Avis » d'une école, établissement ou auto-école (maquette,
 * 2026-12-21 ; l'auto-école le copie, demande du même jour) : à gauche le
 * résumé des notes et « Donner mon avis » ; à droite « Avis des apprenants »,
 * le tri, les pastilles Tous · Étudiants · Anciens étudiants · Entreprises
 * (avec leur nombre), puis les avis (comme avant : « il fallait laisser comme
 * c'était ») et « Voir plus d’avis ». Sous chaque avis : Utile, Signaler ;
 * l'école connectée répond.
 */
export function OngletAvis({ genre, id, nom, sigle, note, avis, repartition, invitation, reponseDe }: { genre: 'etablissement' | 'auto-ecole'; id: string; nom: string; sigle: string; note: number; avis: Avis[]; repartition: { etoiles: number; pct: number }[]; invitation: string; reponseDe: string }) {
  const { t } = useTranslation('schools')
  const { t: tr } = useTranslation('reviews')
  const { account } = useSession()
  const [tri, setTri] = useState<Tri>('recents')
  const [profil, setProfil] = useState<Profil>('tous')
  const [montres, setMontres] = useState(PAR_PAGE)
  const [donner, setDonner] = useState(false)
  const [signaler, setSignaler] = useState<string | null>(null)
  const [signales, setSignales] = useState<string[]>([])
  // Sa propre page (aperçu) : pas de « Donner mon avis » ; « Répondre » reste.
  const maPage = account?.ecoleId === id
  // L'équipe YIBOLO lit les avis (administration) sans y agir.
  const lecture = account?.role === 'administrateur'
  const ouvrirAvis = maPage || lecture ? undefined : () => setDonner(true)
  // Un avis sans profil (écrit avant les pastilles) compte parmi les étudiants.
  const profilDe = (a: Avis): ProfilAvis => a.profil ?? 'etudiant'
  const nombres = Object.fromEntries(PROFILS_AVIS.map((p) => [p, avis.filter((a) => profilDe(a) === p).length])) as Record<ProfilAvis, number>
  const filtres = profil === 'tous' ? avis : avis.filter((a) => profilDe(a) === profil)
  const liste = [...filtres].sort((a, b) => (tri === 'mieuxNotes' ? b.note - a.note : tri === 'utiles' ? (b.utile ?? 0) - (a.utile ?? 0) : 0) || b.le.localeCompare(a.le))
  const reste = liste.length - montres
  const changer =
    <V,>(f: (v: V) => void) =>
    (v: V) => {
      f(v)
      setMontres(PAR_PAGE)
    }
  const fenetres = (
    <>
      <ModaleAvis genre={genre} id={id} nom={nom} open={donner} onClose={() => setDonner(false)} />
      <FenetreSignalement avisId={signaler} cible={genre} onClose={() => setSignaler(null)} onSignale={(id) => setSignales((x) => [...x, id])} />
    </>
  )
  if (avis.length === 0)
    return (
      <Carte>
        <AucunAvis texte={invitation} onDonner={ouvrirAvis} />
        {fenetres}
      </Carte>
    )
  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      <Carte>
        <ResumeAvis colonne note={note} nombre={t('fiche.avis.nombre', { count: avis.length })} repartition={repartition} onDonner={ouvrirAvis} />
      </Carte>
      <section aria-labelledby="titre-avis" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-0.5">
          <h2 id="titre-avis" className="flex items-center gap-2.5 text-xl font-extrabold text-foreground">
            <MessageCircleMore className="size-6 shrink-0 text-primary" aria-hidden />
            {t('fiche.avis.titre', { n: avis.length })}
          </h2>
          <MenuTri<Tri> libelle={t('fiche.avis.trier')} valeur={tri} onChange={changer(setTri)} options={(['recents', 'mieuxNotes', 'utiles'] as const).map((v) => ({ valeur: v, libelle: t(`fiche.avis.tris.${v}`) }))} />
        </div>
        <RangeePuces<Profil>
          ariaLabel={tr('blocs.filtreProfil')}
          valeur={profil}
          onChange={changer(setProfil)}
          className="max-sm:mx-0 max-sm:px-4"
          options={[{ valeur: 'tous', libelle: tr('blocs.profils.tous', { n: avis.length }) }, ...PROFILS_AVIS.filter((p) => nombres[p] > 0).map((p) => ({ valeur: p, libelle: tr(`blocs.profils.${p}`, { n: nombres[p] }), icone: ICONES_PROFIL_AVIS[p] }))]}
        />
        <Carte as="div" className="[&>article:first-child]:border-t-0 [&>article:first-child]:pt-0">
          {liste.slice(0, montres).map((a) => (
            <LigneAvis key={a.id} a={a} table={genre === 'etablissement' ? 'avisEtablissements' : 'avisAutoEcoles'} ecole={sigle} reponseDe={reponseDe} peutRepondre={maPage} lecture={lecture} signale={signales.includes(a.id)} onSignaler={() => setSignaler(a.id)} />
          ))}
        </Carte>
        {reste > 0 && (
          <Button variant="outline" onClick={() => setMontres((n) => n + PAR_PAGE)} className="self-center max-sm:mx-4 max-sm:w-[calc(100%-2rem)]">
            {tr('blocs.voirPlus', { n: reste })}
            <ChevronDown className="size-4" aria-hidden />
          </Button>
        )}
      </section>
      {fenetres}
    </div>
  )
}

/** Un avis d'école : Utile, Signaler pour les visiteurs ; Répondre / Modifier / Retirer pour l'école sur sa page. */
function LigneAvis({ a, table, ecole, reponseDe, peutRepondre, lecture, signale, onSignaler }: { a: Avis; table: 'avisEtablissements' | 'avisAutoEcoles'; ecole: string; reponseDe: string; peutRepondre: boolean; lecture: boolean; signale: boolean; onSignaler: () => void }) {
  const { t: tr } = useTranslation('reviews')
  const reponse = useReponseAvis(a, table, ecole)
  return (
    <ArticleAvis
      avatar={a.avatar}
      nom={a.nom}
      role={tr(`donnerAvis.profils.${a.profil ?? 'etudiant'}`)}
      meta={quandAvis(a.le)}
      note={a.note}
      texte={a.texte}
      actions={peutRepondre ? <ActionsReponse reponse={reponse} /> : lecture ? null : <ActionsAvis avisId={a.id} table={table} utile={a.utile ?? 0} signale={signale} onSignaler={onSignaler} />}
    >
      {a.reponse && !reponse.ouverte && <ReponseAvis titre={reponseDe} date={dateReponse(a.reponse.le)} texte={a.reponse.texte} />}
      <FormulaireReponse reponse={reponse} />
    </ArticleAvis>
  )
}
