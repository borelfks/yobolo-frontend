import { ChevronRight } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ENFANT, rechercheLieu, type Lieu, type StatutLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'
import { BadgeStatutLieu } from './BadgeStatutLieu'

/**
 * 10.10 La recherche sur les trois niveaux (« Yaoundé ») : « N résultats pour
 * « … » », « Effacer la recherche », puis chaque lieu avec son niveau, son
 * statut, son chemin et son résumé ; sans résultat, « + Ajouter un lieu ».
 */
export function ResultatsLieux({
  q,
  resultats,
  trouver,
  statut,
  onEffacer,
  onOuvrir,
  onAjouter,
}: {
  q: string
  resultats: Lieu[]
  trouver: (cle: string) => Lieu
  statut: (l: Lieu) => StatutLieu
  onEffacer: () => void
  onOuvrir: () => void
  onAjouter: () => void
}) {
  const { t } = useTranslation('admin-referentiels')
  const resume = (n: Lieu) => {
    const etabs = n.places.length ? t('geo.compte.etablissements', { count: n.places.length }) : t('geo.compte.aucunEtablissement')
    const sous = ENFANT[n.niveau]
    if (!sous) return etabs
    return [n.chef && t('geo.compte.chefLieu', { nom: n.chef }), t(`geo.compte.${sous}`, { count: n.enfants.length }), etabs].filter(Boolean).join(' · ')
  }
  const chemin = (n: Lieu) => n.parents.slice(1).map((c) => trouver(c).nom).join(' › ') || t('geo.pays')

  const colonnes: Colonne<Lieu>[] = [
    {
      id: 'lieu',
      entete: t('geo.colonnes.lieu'),
      largeur: 'minmax(0, 1fr)',
      cellule: (n) => {
        const actif = statut(n).actif
        return (
          <Link
            to="/admin/referentiels/decoupage-geographique"
            search={rechercheLieu(n.cle)}
            onClick={onOuvrir}
            aria-label={t('geo.resultats.ouvrir', { nom: n.nom })}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-foreground no-underline"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <b className={actif ? 'text-ui' : 'text-ui text-subtle-foreground line-through'}>{n.nom}</b>
                <Badge variant="blue">{t(`geo.niveaux.${n.niveau}`)}</Badge>
                <BadgeStatutLieu lieu={n} statut={statut(n)} />
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                {chemin(n)} · {resume(n)}
              </span>
            </span>
            <ChevronRight className="size-[18px] flex-none text-input" aria-hidden />
          </Link>
        )
      },
    },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-background px-4 py-3">
        <b className="text-ui">{t('geo.resultats.titre', { count: resultats.length, q: q.trim() })}</b>
        <Button variant="link" onClick={onEffacer}>
          {t('geo.resultats.effacer')}
        </Button>
      </div>
      <TableauDonnees
        key={q}
        label={t('geo.resultats.titre', { count: resultats.length, q: q.trim() })}
        donnees={resultats}
        colonnes={colonnes}
        getId={(n) => n.cle}
        vide={{
          titre: t('geo.resultats.aucun'),
          texte: t('geo.resultats.aucunTexte'),
          action: (
            <Button variant="secondary" size="md" onClick={onAjouter}>
              {t('geo.ajouterLieu')}
            </Button>
          ),
        }}
        unite={t('geo.unites.lieux')}
      />
    </div>
  )
}
