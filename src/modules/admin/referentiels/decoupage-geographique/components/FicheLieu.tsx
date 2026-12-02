import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { FilAriane } from '@/shared/blocs/EntetePage'
import { ElementFil } from '@/shared/blocs/liensPage'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { num } from '@/shared/utils/format'
import { ENFANT, rechercheLieu, type Lieu, type NiveauLieu, type Place, type StatutLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'
import { BadgeStatutLieu } from './BadgeStatutLieu'
import { MenuLieu, type ActionsLieu } from './MenuLieu'
import { Conseil } from '@/shared/blocs/Formulaire'

type Filtre = 'tous' | 'avec' | 'off'
const FILTRES: Filtre[] = ['tous', 'avec', 'off']

/** Les quartiers saisis par les comptes placés dans un lieu, avec leur nombre (« Bastos (Yaoundé) · 2 »). */
function quartiersDe(places: Place[]) {
  const n = new Map<string, { nom: string; ville: string; count: number }>()
  for (const p of places) {
    const cle = `${p.quartier}|${p.ville}`
    const q = n.get(cle) ?? { nom: p.quartier, ville: p.ville, count: 0 }
    q.count += 1
    n.set(cle, q)
  }
  return [...n.values()]
}

/**
 * La fiche du lieu ouvert (10.6 à 10.9) : « ‹ parent » (téléphone), fil « Où
 * vous êtes », nom et badges, chef-lieu, actions, chiffres, sous-divisions
 * (filtres, tableau, menu « … ») et quartiers saisis.
 */
export function FicheLieu({
  lieu,
  trouver,
  statut,
  onAjouter,
  ...actions
}: { lieu: Lieu; trouver: (cle: string) => Lieu; statut: (l: Lieu) => StatutLieu; onAjouter: (niveau: NiveauLieu) => void } & ActionsLieu) {
  const { t } = useTranslation('admin-referentiels')
  const [filtre, setFiltre] = useState<Filtre>('tous')
  const st = statut(lieu)
  const chemin = [...lieu.parents, lieu.cle].map(trouver)
  const parent = lieu.parents.length ? trouver(lieu.parents[lieu.parents.length - 1] ?? '') : null
  const region = lieu.parents[1] ? trouver(lieu.parents[1]) : null
  const enfantNiv = ENFANT[lieu.niveau]
  const enfants = lieu.enfants.map(trouver)
  const garde = (f: Filtre) => (n: Lieu) => f === 'tous' || (f === 'avec' && n.places.length > 0) || (f === 'off' && !statut(n).actif)
  const quartiers = quartiersDe(lieu.places)
  const oui = (x: boolean) => t(x ? 'geo.tuiles.oui' : 'geo.tuiles.non')
  const nbArrs = enfants.reduce((s, d) => s + d.enfants.length, 0)
  const nbDeps = enfants.reduce((s, r) => s + r.enfants.length, 0)
  const nbArrsPays = enfants.reduce((s, r) => s + r.enfants.reduce((x, d) => x + trouver(d).enfants.length, 0), 0)

  const tuiles: { nom: string; valeur: string }[] = {
    pays: [
      { nom: t('geo.tuiles.regions'), valeur: num(enfants.length) },
      { nom: t('geo.tuiles.departements'), valeur: num(nbDeps) },
      { nom: t('geo.tuiles.arrondissements'), valeur: num(nbArrsPays) },
      { nom: t('geo.tuiles.etablissements'), valeur: num(lieu.places.length) },
    ],
    reg: [
      { nom: t('geo.tuiles.departements'), valeur: num(enfants.length) },
      { nom: t('geo.tuiles.arrondissements'), valeur: num(nbArrs) },
      { nom: t('geo.tuiles.etablissements'), valeur: num(lieu.places.length) },
      { nom: t('geo.tuiles.proposeeInscription'), valeur: oui(st.actif) },
    ],
    dep: [
      { nom: t('geo.tuiles.arrondissements'), valeur: num(enfants.length) },
      { nom: t('geo.tuiles.etablissements'), valeur: num(lieu.places.length) },
      { nom: t('geo.tuiles.quartiers'), valeur: num(quartiers.length) },
      { nom: t('geo.tuiles.proposeInscription'), valeur: oui(st.actif) },
    ],
    arr: [
      { nom: t('geo.tuiles.etablissements'), valeur: num(lieu.places.length) },
      { nom: t('geo.tuiles.quartiers'), valeur: num(quartiers.length) },
      { nom: t('geo.tuiles.proposeInscription'), valeur: oui(st.actif) },
    ],
  }[lieu.niveau]

  const meta = {
    pays: t('geo.meta.pays', { capitale: t('geo.capitale') }),
    reg: t('geo.meta.reg', { chef: lieu.chef || '—' }),
    dep: t('geo.meta.dep', { chef: lieu.chef || '—', region: parent?.nom ?? '' }),
    arr: t('geo.meta.arr', { departement: parent?.nom ?? '', region: region?.nom ?? '' }),
  }[lieu.niveau]

  const etabs = (n: Lieu) => (n.places.length ? t('geo.compte.etablissements', { count: n.places.length }) : t('geo.compte.aucunEtablissement'))
  const colonnes: Colonne<Lieu>[] = [
    {
      id: 'nom',
      entete: t('geo.colonnes.nom'),
      largeur: 'minmax(0, 1.6fr)',
      cellule: (n) => {
        const actif = statut(n).actif
        return (
          <span className="flex min-w-0 flex-col gap-0.5">
            <Link
              to="/admin/referentiels/decoupage-geographique"
              search={rechercheLieu(n.cle)}
              className={actif ? 'self-start text-ui font-bold text-primary no-underline hover:underline' : 'self-start text-ui font-bold text-subtle-foreground line-through'}
            >
              {n.nom}
            </Link>
            <span className="text-xs font-medium text-muted-foreground">{n.niveau === 'arr' ? etabs(n) : n.chef ? t('geo.compte.chefLieu', { nom: n.chef }) : t('geo.compte.nouveauLieu')}</span>
          </span>
        )
      },
    },
    {
      id: 'sous',
      entete: t(enfantNiv === 'arr' ? 'geo.colonnes.quartiers' : 'geo.colonnes.sousDivisions'),
      largeur: 'minmax(0, 1fr)',
      cellule: (n) => {
        const sousNiv = ENFANT[n.niveau]
        if (!sousNiv) return quartiersDe(n.places).length ? num(quartiersDe(n.places).length) : '—'
        return t(`geo.compte.${sousNiv}`, { count: n.enfants.length })
      },
    },
    { id: 'etabs', entete: t('geo.colonnes.etablissements'), largeur: 'minmax(0, 1fr)', cellule: (n) => (n.places.length ? num(n.places.length) : '—') },
    { id: 'statut', entete: t('geo.colonnes.statut'), largeur: '150px', cellule: (n) => <BadgeStatutLieu lieu={n} statut={statut(n)} /> },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-3.5">
      {parent && (
        <Button asChild variant="link" className="self-start xl:hidden">
          <Link to="/admin/referentiels/decoupage-geographique" search={rechercheLieu(parent.cle)}>
            {t('geo.retour', { nom: parent.nom })}
          </Link>
        </Button>
      )}
      <div>
        <FilAriane label={t('geo.ouVousEtes')}>
          {chemin.map((c) => (
            <ElementFil key={c.cle} to="/admin/referentiels/decoupage-geographique" search={rechercheLieu(c.cle)} activeOptions={{ exact: true, includeSearch: true }}>
              {c.nom}
            </ElementFil>
          ))}
        </FilAriane>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-extrabold">{lieu.nom}</h3>
            <Badge variant="blue">{t(`geo.niveaux.${lieu.niveau}`)}</Badge>
            {lieu.niveau !== 'pays' && <BadgeStatutLieu lieu={{ ...lieu, nouveau: false }} statut={st} />}
            {lieu.nouveau && <Badge variant="amber">{t('geo.statut.nouveau')}</Badge>}
          </div>
          <span className="text-sm text-muted-foreground">{meta}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {enfantNiv && st.actif && (
            <Button size="md" onClick={() => onAjouter(enfantNiv)}>
              {t(`geo.actions.ajouter.${enfantNiv}`)}
            </Button>
          )}
          {lieu.niveau !== 'pays' && (
            <Button size="md" variant="outline" onClick={() => actions.onRenommer(lieu)}>
              {t('geo.actions.renommer')}
            </Button>
          )}
          {lieu.niveau !== 'pays' &&
            !st.herite &&
            (st.actif ? (
              <Button size="md" variant="destructive" onClick={() => actions.onDesactiver(lieu)}>
                {t('geo.actions.desactiver')}
              </Button>
            ) : (
              <Button size="md" variant="secondary" onClick={() => actions.onReactiver(lieu)}>
                {t('geo.actions.reactiver')}
              </Button>
            ))}
        </div>
      </div>
      {st.herite && <Conseil titre={t('geo.herite.titre')}>{t('geo.herite.texte', { nom: st.herite })}</Conseil>}
      <Grille colonnes="quatre" className={tuiles.length === 3 ? 'md:grid-cols-3' : undefined}>
        {tuiles.map((k) => (
          <TuileChiffre key={k.nom} nom={k.nom} valeur={k.valeur} />
        ))}
      </Grille>

      {enfantNiv && (
        <div className="flex flex-col gap-2.5 pt-1.5">
          <h4 className="text-base font-extrabold">{t(`geo.enfants.${lieu.niveau === 'pays' ? 'pays' : lieu.niveau === 'reg' ? 'reg' : 'dep'}`, { nom: lieu.nom })}</h4>
          <TableauDonnees
            key={filtre}
            label={t(`geo.enfants.${lieu.niveau === 'pays' ? 'pays' : lieu.niveau === 'reg' ? 'reg' : 'dep'}`, { nom: lieu.nom })}
            donnees={enfants.filter(garde(filtre))}
            colonnes={colonnes}
            getId={(n) => n.cle}
            puces={
              <ToggleGroup
                type="single"
                variant="outline"
                aria-label={t('geo.filtres.aria')}
                value={filtre}
                onValueChange={(v) => setFiltre(FILTRES.find((f) => f === v) ?? 'tous')}
                className="flex-wrap"
              >
                {FILTRES.map((f) => (
                  <ToggleGroupItem key={f} value={f}>
                    {t(`geo.filtres.${f}`, { count: enfants.filter(garde(f)).length })}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            }
            largeurActions="40px"
            actions={(n) => <MenuLieu lieu={n} statut={statut(n)} {...actions} />}
            vide={{ titre: t('geo.videFiltre.titre'), texte: t('geo.videFiltre.texte') }}
            unite={t(`geo.unites.${enfantNiv}`)}
          />
        </div>
      )}

      {(lieu.niveau === 'dep' || lieu.niveau === 'arr') && (
        <div className="flex flex-col gap-2.5 pt-1.5">
          <h4 className="text-base font-extrabold">{t('geo.quartiers.titre')}</h4>
          <span className="text-sm text-muted-foreground">{t('geo.quartiers.aide')}</span>
          {quartiers.length ? (
            <div className="flex flex-wrap gap-2">
              {quartiers.map((q) => (
                <Badge key={`${q.nom}|${q.ville}`} variant="gray" className="h-[30px] text-meta">
                  {t('geo.quartiers.badge', { nom: q.nom, ville: q.ville, count: q.count })}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">{t('geo.quartiers.vide')}</span>
          )}
        </div>
      )}
    </div>
  )
}
