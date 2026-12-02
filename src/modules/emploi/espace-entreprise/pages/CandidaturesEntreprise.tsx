import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import { data } from '@/data'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { Initiales } from '@/shared/blocs/Rangees'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Candidature, StatutCandidature } from '@/shared/types'
import { dateRelative, horodatage } from '@/shared/utils/dates'
import { initials } from '@/shared/utils/format'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'
import { BadgeCandidature } from '@/modules/emploi/espace-entreprise/components/BlocsEntreprise'
import { FenetreDossier } from '@/modules/emploi/espace-entreprise/components/FenetreDossier'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'

type Filtre = 'toutes' | StatutCandidature

/**
 * « Candidatures » (canevas « Entreprise › Candidatures ») : recherche, offre
 * (`?offre=`), puces par statut, puis chaque candidat avec « Voir le dossier »,
 * Retenir et Refuser. Le candidat est prévenu de la décision (notification).
 */
export function CandidaturesEntreprise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Candidatures />
    </ChargementDonnees>
  )
}

function Candidatures() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const { t: tc } = useTranslation()
  const { entreprise, offres, candidatures } = useMonEntreprise()
  const [recherche, setRecherche] = useParametresRecherche()
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [ouverte, setOuverte] = useState<string | null>(null)
  if (!entreprise) return <MessagePage type="404" />

  const offre = recherche.get('offre') ?? 'toutes'
  const titreOffre = (id: string) => offres.find((o) => o.id === id)?.titre ?? '—'
  const deLOffre = candidatures.filter((c) => offre === 'toutes' || c.offreId === offre)
  const nombre = (s: StatutCandidature) => deLOffre.filter((c) => c.statut === s).length
  const visibles = deLOffre.filter((c) => filtre === 'toutes' || c.statut === filtre)
  const choisirOffre = (v: string) => setRecherche(v === 'toutes' ? new URLSearchParams() : new URLSearchParams({ offre: v }), { replace: true })

  const decider = async (c: Candidature, statut: StatutCandidature) => {
    try {
      await data.update('candidatures', c.id, { statut })
      // Le candidat est prévenu d'une décision (pas d'un retour à « Nouvelle »).
      if (c.compteId && statut !== 'nouvelle') {
        const valeurs = { entreprise: entreprise.nom, offre: titreOffre(c.offreId) }
        await notifier(c.compteId, {
          type: 'message',
          titre: statut === 'retenue' ? t('notification.retenueTitre') : t('notification.refuseeTitre'),
          texte: statut === 'retenue' ? t('notification.retenueTexte', valeurs) : t('notification.refuseeTexte', valeurs),
          quand: horodatage(),
        })
      }
      toast.success(statut === 'retenue' ? t('retenue', { nom: c.nom }) : statut === 'refusee' ? t('refusee', { nom: c.nom }) : t('remise', { nom: c.nom }))
      setOuverte(null)
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    }
  }
  const dossier = candidatures.find((c) => c.id === ouverte) ?? null

  return (
    <div className="flex flex-col gap-2">
      <EntetePro racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }} miettes={[{ label: t('titre') }]} titre={t('titre')} sousTitre={t('sousTitre')} />
      <TableauDonnees<Candidature>
        label={t('liste')}
        donnees={visibles}
        getId={(c) => c.id}
        unite={t('unite')}
        recherche={{ placeholder: t('recherche'), texte: (c) => `${c.nom} ${c.ville ?? ''} ${c.profil ?? ''}` }}
        filtres={<FiltreDeroulant label={t('offre')} valeur={offre} surChoix={choisirOffre} tous={{ valeur: 'toutes', libelle: t('toutesOffres') }} options={offres.map((o) => ({ valeur: o.id, libelle: o.titre }))} />}
        puces={
          <ToggleGroup type="single" variant="outline" value={filtre} onValueChange={(v) => v && setFiltre(v as Filtre)} aria-label={t('colonnes.statut')} className="flex-wrap">
            <ToggleGroupItem value="toutes">{t('toutes', { count: deLOffre.length })}</ToggleGroupItem>
            <ToggleGroupItem value="nouvelle">{t('nouvelles', { count: nombre('nouvelle') })}</ToggleGroupItem>
            <ToggleGroupItem value="retenue">{t('retenues', { count: nombre('retenue') })}</ToggleGroupItem>
            <ToggleGroupItem value="refusee">{t('refusees', { count: nombre('refusee') })}</ToggleGroupItem>
          </ToggleGroup>
        }
        colonnes={[
          {
            id: 'candidat',
            entete: t('colonnes.candidat'),
            largeur: 'minmax(0, 1.6fr)',
            cellule: (c) => (
              <>
                <Initiales texte={initials(c.nom)} taille="moyenne" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="text-ui text-foreground">{c.nom}</b>
                  <span className="text-meta text-muted-foreground">{[c.ville, c.profil].filter(Boolean).join(' · ')}</span>
                </span>
              </>
            ),
          },
          { id: 'offre', entete: t('colonnes.offre'), largeur: 'minmax(0, 1.3fr)', cellule: (c) => titreOffre(c.offreId) },
          { id: 'recue', entete: t('colonnes.recue'), largeur: '120px', cellule: (c) => <span className="text-muted-foreground">{dateRelative(c.le)}</span> },
          { id: 'pieces', entete: t('colonnes.pieces'), largeur: '110px', cellule: (c) => <span className="text-meta text-muted-foreground">{c.pieces.map((p) => p.nom).join(', ')}</span> },
          { id: 'statut', entete: t('colonnes.statut'), largeur: '110px', cellule: (c) => <BadgeCandidature statut={c.statut} /> },
        ]}
        largeurActions="250px"
        actions={(c) => (
          <>
            <Button variant="outline" size="sm" onClick={() => setOuverte(c.id)}>
              {t('voir')}
            </Button>
            {c.statut === 'nouvelle' ? (
              <>
                <Button variant="outline" size="sm" className="border-success text-success" onClick={() => void decider(c, 'retenue')}>
                  {t('retenir')}
                </Button>
                <Button variant="outline" size="icon-sm" className="border-destructive text-destructive-hover" aria-label={t('refuserAria', { nom: c.nom })} onClick={() => void decider(c, 'refusee')}>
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
      <FenetreDossier candidature={dossier} offre={dossier ? titreOffre(dossier.offreId) : undefined} onFermer={() => setOuverte(null)} onDecider={(c, s) => void decider(c, s)} />
    </div>
  )
}
