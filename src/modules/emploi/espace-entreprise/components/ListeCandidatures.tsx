import { useCandidatureVerifiee, useComptes } from '@/data/hooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { MessagePage } from '@/shared/blocs/Etats'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { Portrait } from '@/shared/blocs/Rangees'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Candidature, StatutCandidature } from '@/shared/types'
import { dateRelative } from '@/shared/utils/dates'
import { BadgeCandidature, BadgeVerifie } from '@/shared/blocs/BadgesEmploi'
import { FenetreRefus } from '@/modules/emploi/espace-entreprise/components/FenetreRefus'
import { FenetreDossier } from '@/modules/emploi/espace-entreprise/components/FenetreDossier'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { useDecisionCandidature } from '@/modules/emploi/espace-entreprise/hooks/useDecisionCandidature'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { FILTRES_ETAT, filtreDeLEtat, type FiltreEtat } from '@/shared/utils/entretiens'

type Filtre = 'toutes' | 'verifies' | FiltreEtat
type Tri = 'verifies' | 'recentes'

/**
 * La liste des candidatures de l'entreprise : recherche, offre (`?offre=`),
 * tri, puces par statut, puis chaque candidat avec « Voir le dossier »,
 * Retenir et Refuser ; le candidat est prévenu de la décision. `offreFixe` :
 * celles d'une seule offre (page de l'offre), sans filtre ni colonne d'offre.
 */
export function ListeCandidatures({ offreFixe }: { offreFixe?: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const { entreprise, offres, candidatures } = useMonEntreprise()
  const [recherche, setRecherche] = useParametresRecherche()
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [tri, setTri] = useState<Tri>('verifies')
  const [ouverte, setOuverte] = useState<string | null>(null)
  const [aRefuser, setARefuser] = useState<Candidature | null>(null)
  const verifiee = useCandidatureVerifiee()
  // La photo du candidat (son compte) ; sans photo, sa silhouette selon sa civilité.
  const comptes = useComptes()
  const photoDuCandidat = (compteId?: string) => {
    const c = comptes.find((x) => x.id === compteId)
    return { src: c?.avatar || undefined, civilite: c?.civilite }
  }
  const deciderSur = useDecisionCandidature()
  const etat = useEtatCandidature()
  if (!entreprise) return <MessagePage type="404" />

  const offre = offreFixe ?? recherche.get('offre') ?? 'toutes'
  const titreOffre = (id: string) => offres.find((o) => o.id === id)?.titre ?? '—'
  const deLOffre = candidatures.filter((c) => offre === 'toutes' || c.offreId === offre)
  // Les puces suivent l'état de la candidature (avec son entretien), le même que chez le candidat.
  const nombre = (f: FiltreEtat) => deLOffre.filter((c) => filtreDeLEtat(etat(c)) === f).length
  // « Profils vérifiés d’abord » (canevas) : à date égale, les plus récentes en premier.
  const visibles = deLOffre
    .filter((c) => filtre === 'toutes' || (filtre === 'verifies' ? verifiee(c) : filtreDeLEtat(etat(c)) === filtre))
    .sort((a, b) => (tri === 'verifies' ? Number(verifiee(b)) - Number(verifiee(a)) : 0) || b.le.localeCompare(a.le))
  const choisirOffre = (v: string) => setRecherche(v === 'toutes' ? new URLSearchParams() : new URLSearchParams({ offre: v }), { replace: true })

  const decider = async (c: Candidature, statut: StatutCandidature, motif?: string, message?: string) => {
    if (await deciderSur(c, statut, motif, message)) setOuverte(null)
  }
  const dossier = candidatures.find((c) => c.id === ouverte) ?? null

  return (
    <>
      <TableauDonnees<Candidature>
        label={t('liste')}
        donnees={visibles}
        getId={(c) => c.id}
        unite={t('unite')}
        recherche={{ placeholder: t('recherche'), texte: (c) => `${c.nom} ${c.ville ?? ''} ${c.profil ?? ''}` }}
        filtres={
          <>
            {!offreFixe && <FiltreDeroulant label={t('offre')} valeur={offre} surChoix={choisirOffre} tous={{ valeur: 'toutes', libelle: t('toutesOffres') }} options={offres.map((o) => ({ valeur: o.id, libelle: o.titre }))} />}
            <FiltreDeroulant<Tri> label={t('tri')} valeur={tri} surChoix={setTri} options={[{ valeur: 'verifies', libelle: t('tris.verifies') }, { valeur: 'recentes', libelle: t('tris.recentes') }]} />
          </>
        }
        puces={
          <ToggleGroup type="single" variant="outline" value={filtre} onValueChange={(v) => v && setFiltre(v as Filtre)} aria-label={t('colonnes.statut')} className="flex-wrap">
            <ToggleGroupItem value="toutes">{t('toutes', { count: deLOffre.length })}</ToggleGroupItem>
            <ToggleGroupItem value="verifies">{t('verifies', { count: deLOffre.filter(verifiee).length })}</ToggleGroupItem>
            {FILTRES_ETAT.map((f) => (
              <ToggleGroupItem key={f} value={f}>
                {t(`puces.${f}`, { count: nombre(f) })}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
        colonnes={[
          {
            id: 'candidat',
            entete: t('colonnes.candidat'),
            largeur: 'minmax(0, 1.6fr)',
            cellule: (c) => (
              <>
                <Portrait {...photoDuCandidat(c.compteId)} taille="moyenne" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <b className="text-ui text-foreground">{c.nom}</b>
                    {verifiee(c) && <BadgeVerifie />}
                  </span>
                  <span className="text-meta text-muted-foreground">{[c.ville, c.profil].filter(Boolean).join(' · ')}</span>
                </span>
              </>
            ),
          },
          ...(offreFixe ? [] : [{ id: 'offre', entete: t('colonnes.offre'), largeur: 'minmax(0, 1.3fr)', cellule: (c: Candidature) => titreOffre(c.offreId) }]),
          { id: 'recue', entete: t('colonnes.recue'), largeur: '120px', cellule: (c) => <span className="text-muted-foreground">{dateRelative(c.le)}</span> },
          { id: 'pieces', entete: t('colonnes.pieces'), largeur: '110px', cellule: (c) => <span className="text-meta text-muted-foreground">{c.pieces.map((p) => p.nom).join(', ') || t('dossier.aucunePiece')}</span> },
          { id: 'statut', entete: t('colonnes.statut'), largeur: '110px', cellule: (c) => <BadgeCandidature etat={etat(c)} /> },
        ]}
        largeurActions="250px"
        actions={(c) => (
          <>
            <Button variant="outline" size="sm" onClick={() => setOuverte(c.id)}>
              {t('voir')}
            </Button>
            {c.statut === 'nouvelle' || c.statut === 'attente' ? (
              <>
                <Button variant="outline" size="sm" className="border-success text-success" onClick={() => void decider(c, 'retenue')}>
                  {t('retenir')}
                </Button>
                <Button variant="outline" size="icon-sm" className="border-destructive text-destructive-hover" aria-label={t('refuserAria', { nom: c.nom })} onClick={() => setARefuser(c)}>
                  <X aria-hidden />
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => void decider(c, 'nouvelle')}>
                {t('annuler')}
              </Button>
            )}
          </>
        )}
        vide={{ titre: t('videTitre'), texte: candidatures.length ? t('videRecherche') : t('videTexte') }}
      />
      <FenetreDossier
        candidature={dossier}
        offre={dossier ? offres.find((o) => o.id === dossier.offreId) : undefined}
        onFermer={() => setOuverte(null)}
        onDecider={(c, s) => {
          if (s === 'refusee') {
            setOuverte(null)
            setARefuser(c)
          } else void decider(c, s)
        }}
      />
      <FenetreRefus candidature={aRefuser} offre={aRefuser ? titreOffre(aRefuser.offreId) : undefined} onFermer={() => setARefuser(null)} onRefuser={(c, motif, message) => decider(c, 'refusee', motif, message)} />
    </>
  )
}
