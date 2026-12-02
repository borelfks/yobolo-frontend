import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CarteSection } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonTable, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'
import { ChampRecherche } from '@/modules/admin/referentiels/components/ChampRecherche'
import { EnteteReferentiels } from '@/modules/admin/referentiels/components/EnteteReferentiels'
import { sansAccent } from '@/modules/admin/referentiels/referentiels'
import { ArbreLieux } from '@/modules/admin/referentiels/decoupage-geographique/components/ArbreLieux'
import { FenetreAjoutLieu, FenetreDesactiverLieu, FenetreRenommerLieu } from '@/modules/admin/referentiels/decoupage-geographique/components/FenetresLieu'
import { FicheLieu } from '@/modules/admin/referentiels/decoupage-geographique/components/FicheLieu'
import { ResultatsLieux } from '@/modules/admin/referentiels/decoupage-geographique/components/ResultatsLieux'
import { ENFANT, rechercheLieu, useActionsLieu, useArbreDecoupage, type Lieu, type NiveauLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'

/** 10.6 à 10.13 Référentiels › Découpage géographique. */
export function DecoupageGeographique() {
  return (
    <>
      <EnteteReferentiels />
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonTable rows={10} columns={4} />
          </SkeletonZone>
        }
      >
        <ExplorateurLieux />
      </ChargementDonnees>
    </>
  )
}

type Fenetre = { type: 'ajouter'; niveau: NiveauLieu; cible: Lieu } | { type: 'renommer'; lieu: Lieu } | { type: 'desactiver'; lieu: Lieu } | null

/**
 * L'explorateur du canevas : recherche et « + Ajouter un lieu », l'arbre à
 * gauche (ordinateur), à droite la fiche du lieu ouvert ou les résultats de
 * la recherche. Le lieu et la recherche sont dans l'adresse.
 */
function ExplorateurLieux() {
  const { t } = useTranslation('admin-referentiels')
  const { lieu: cleLieu, q } = useSearch({ strict: false })
  const naviguer = useNavigate({ from: '/admin/referentiels/decoupage-geographique' })
  const deco = useArbreDecoupage(t('geo.pays'))
  const actions = useActionsLieu()
  const [saisie, setSaisie] = useState(q ?? '')
  const [fenetre, setFenetre] = useState<Fenetre>(null)
  const fermer = () => setFenetre(null)

  const courant = deco.lieu(cleLieu)
  const cherche = sansAccent(saisie)
  const resultats = cherche ? deco.tous.filter((l) => sansAccent(l.nom).includes(cherche) || sansAccent(l.chef).includes(cherche)) : []

  const chercher = (valeur: string) => {
    setSaisie(valeur)
    void naviguer({ search: (p: Record<string, unknown>) => ({ ...p, q: valeur.trim() ? valeur : undefined }), replace: true })
  }
  const effacer = () => chercher('')
  const ouvrirLieu = () => setSaisie('')
  const ajouter = () => setFenetre({ type: 'ajouter', niveau: ENFANT[courant.niveau] ?? 'arr', cible: courant })

  const valeursActions = {
    onRenommer: (l: Lieu) => setFenetre({ type: 'renommer', lieu: l }),
    onDesactiver: (l: Lieu) => setFenetre({ type: 'desactiver', lieu: l }),
    onReactiver: (l: Lieu) =>
      void actions.activer(l, true).then(() => {
        toast.success(t('geo.toasts.reactive', { nom: l.nom }))
      }),
  }

  return (
    <CarteSection label={t('geo.titre')}>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-extrabold">{t('geo.titre')}</h2>
        <p className="text-sm text-muted-foreground">{t('geo.aide')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <ChampRecherche className="flex-[1_1_260px]" valeur={saisie} onChange={chercher} placeholder={t('geo.recherche')} />
        <Button className="w-full md:w-auto" onClick={ajouter}>
          {t('geo.ajouterLieu')}
        </Button>
      </div>
      <div className="flex flex-col gap-3 xl:grid xl:grid-cols-[300px_minmax(0,1fr)] xl:items-start xl:gap-4">
        <ArbreLieux courant={courant} lieu={deco.lieu} statut={deco.statut} onOuvrir={ouvrirLieu} />
        {cherche ? (
          <ResultatsLieux q={saisie} resultats={resultats} trouver={deco.lieu} statut={deco.statut} onEffacer={effacer} onOuvrir={ouvrirLieu} onAjouter={ajouter} />
        ) : (
          <FicheLieu
            key={courant.cle}
            lieu={courant}
            trouver={deco.lieu}
            statut={deco.statut}
            onAjouter={(niveau) => setFenetre({ type: 'ajouter', niveau, cible: courant })}
            {...valeursActions}
          />
        )}
      </div>

      {fenetre?.type === 'ajouter' && (
        <FenetreAjoutLieu
          niveauInitial={fenetre.niveau}
          cible={fenetre.cible}
          trouver={deco.lieu}
          onFermer={fermer}
          onValider={async (niveau, parent, nom, chef) => {
            await actions.ajouter(niveau, parent, nom, chef)
            toast.success(t('geo.toasts.ajoute', { nom }))
            fermer()
            setSaisie('')
            void naviguer({ search: rechercheLieu(parent.cle) })
          }}
        />
      )}
      {fenetre?.type === 'renommer' && (
        <FenetreRenommerLieu
          lieu={fenetre.lieu}
          onFermer={fermer}
          onValider={async (nom) => {
            if (nom !== fenetre.lieu.nom) {
              await actions.renommer(fenetre.lieu, nom)
              toast.success(t('geo.toasts.renomme', { ancien: fenetre.lieu.nom, nom }))
            }
            fermer()
          }}
        />
      )}
      <FenetreDesactiverLieu
        lieu={fenetre?.type === 'desactiver' ? fenetre.lieu : null}
        onFermer={fermer}
        onValider={() => {
          if (fenetre?.type !== 'desactiver') return
          const l = fenetre.lieu
          void actions.activer(l, false).then(() => {
            toast.success(t('geo.toasts.desactive', { nom: l.nom }))
          })
          fermer()
        }}
      />
    </CarteSection>
  )
}
