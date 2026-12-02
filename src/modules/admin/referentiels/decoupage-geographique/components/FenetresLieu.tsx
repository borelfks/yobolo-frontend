import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { ChampFenetre, FenetreConfirmation, FenetreSaisie } from '@/modules/admin/referentiels/components/Fenetres'
import { sansAccent } from '@/modules/admin/referentiels/referentiels'
import { CLE_PAYS, ENFANT, type Lieu, type NiveauLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'
import { Conseil } from '@/shared/blocs/Formulaire'

const NIVEAUX: NiveauLieu[] = ['reg', 'dep', 'arr']

/** Le lieu auquel un nouveau lieu de ce niveau sera rattaché, d'après le lieu ouvert (comme le canevas). */
function parentPour(niveau: NiveauLieu, cible: Lieu, trouver: (cle: string) => Lieu) {
  if (niveau === 'reg') return trouver(CLE_PAYS)
  const voulu = niveau === 'dep' ? 'reg' : 'dep'
  if (cible.niveau === voulu) return cible
  const cle = cible.parents.find((c) => c.startsWith(`${voulu}:`))
  return cle ? trouver(cle) : null
}

/**
 * 10.11 « Ajouter un lieu » : le niveau (Région, Département, Arrondissement),
 * le lieu de rattachement, le nom et, sauf pour un arrondissement, le chef-lieu.
 */
export function FenetreAjoutLieu({
  niveauInitial,
  cible,
  trouver,
  onFermer,
  onValider,
}: {
  niveauInitial: NiveauLieu
  cible: Lieu
  trouver: (cle: string) => Lieu
  onFermer: () => void
  onValider: (niveau: NiveauLieu, parent: Lieu, nom: string, chef: string) => Promise<void>
}) {
  const { t } = useTranslation('admin-referentiels')
  const [niveau, setNiveau] = useState<NiveauLieu>(niveauInitial)
  const [nom, setNom] = useState('')
  const [chef, setChef] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const parent = parentPour(niveau, cible, trouver)
  const rattache = parent ? [...parent.parents.slice(1), parent.cle].map((c) => trouver(c).nom).join(' › ') : ''

  const valider = async () => {
    const propre = nom.trim()
    if (!parent) return
    if (!propre) return setErreur(t('geo.fenetreAjout.erreur'))
    if (parent.enfants.some((c) => sansAccent(trouver(c).nom) === sansAccent(propre))) return setErreur(t('geo.fenetreAjout.existe'))
    setEnCours(true)
    try {
      await onValider(niveau, parent, propre, chef.trim())
    } finally {
      setEnCours(false)
    }
  }

  return (
    <FenetreSaisie
      ouverte
      onFermer={onFermer}
      titre={t(`geo.fenetreAjout.titres.${niveau}`)}
      libelleValider={t('geo.fenetreAjout.valider')}
      onValider={() => void valider()}
      enCours={enCours}
      validerDesactive={!parent}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">{t('geo.fenetreAjout.niveau')}</legend>
        <ToggleGroup
          type="single"
          variant="outline"
          value={niveau}
          onValueChange={(v) => {
            const n = NIVEAUX.find((x) => x === v)
            if (n) setNiveau(n)
            setErreur('')
          }}
          className="flex-wrap"
        >
          {NIVEAUX.map((n) => (
            <ToggleGroupItem key={n} value={n}>
              {t(`geo.niveaux.${n}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">{t('geo.fenetreAjout.rattache')}</span>
        {parent ? (
          <span className="rounded-md bg-background px-3.5 py-2.5 text-ui font-semibold">{rattache}</span>
        ) : (
          <Conseil>{t(niveau === 'arr' ? 'geo.fenetreAjout.aideRattache.arr' : 'geo.fenetreAjout.aideRattache.dep')}</Conseil>
        )}
      </div>
      <ChampFenetre
        id="lieu-nom"
        libelle={t('geo.fenetreAjout.nom')}
        valeur={nom}
        onChange={(v) => {
          setNom(v)
          setErreur('')
        }}
        placeholder={t('geo.fenetreAjout.exempleNom')}
        erreur={erreur}
        obligatoire
      />
      {niveau !== 'arr' && <ChampFenetre id="lieu-chef" libelle={t('geo.fenetreAjout.chefLieu')} valeur={chef} onChange={setChef} placeholder={t('geo.fenetreAjout.exempleChef')} />}
      <Conseil>{t('geo.fenetreAjout.aide')}</Conseil>
    </FenetreSaisie>
  )
}

/** 10.12 « Renommer un lieu » : le nouveau nom (prérempli) et ce que le changement entraîne. */
export function FenetreRenommerLieu({ lieu, onFermer, onValider }: { lieu: Lieu; onFermer: () => void; onValider: (nom: string) => Promise<void> }) {
  const { t } = useTranslation('admin-referentiels')
  const [nom, setNom] = useState(lieu.nom)
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const k = lieu.places.length

  const valider = async () => {
    const propre = nom.trim()
    if (!propre) return setErreur(t('geo.fenetreRenommer.erreur'))
    setEnCours(true)
    try {
      await onValider(propre)
    } finally {
      setEnCours(false)
    }
  }

  return (
    <FenetreSaisie ouverte onFermer={onFermer} titre={t('geo.fenetreRenommer.titre', { nom: lieu.nom })} libelleValider={t('geo.fenetreRenommer.valider')} onValider={() => void valider()} enCours={enCours}>
      <ChampFenetre
        id="lieu-renommer"
        libelle={t('geo.fenetreRenommer.nom')}
        valeur={nom}
        onChange={(v) => {
          setNom(v)
          setErreur('')
        }}
        erreur={erreur}
        obligatoire
      />
      <p className="text-sm text-foreground-soft">
        {t('geo.fenetreRenommer.texte')} {k ? t('geo.fenetreRenommer.places', { count: k }) : t('geo.fenetreRenommer.aucun')}
      </p>
    </FenetreSaisie>
  )
}

/** 10.13 « Désactiver un lieu » : ce qui ne sera plus proposé, les établissements qui gardent leur adresse. */
export function FenetreDesactiverLieu({ lieu, onFermer, onValider }: { lieu: Lieu | null; onFermer: () => void; onValider: () => void }) {
  const { t } = useTranslation('admin-referentiels')
  const sous = lieu ? ENFANT[lieu.niveau] : null
  const k = lieu?.places.length ?? 0
  const texte = lieu
    ? [
        t('geo.fenetreDesactiver.texte', {
          nom: lieu.nom,
          enfants: sous && lieu.enfants.length ? t('geo.fenetreDesactiver.enfants', { liste: t(`geo.compte.${sous}`, { count: lieu.enfants.length }) }) : '',
        }),
        k ? t('geo.fenetreDesactiver.places', { count: k }) : t('geo.fenetreDesactiver.aucun'),
        t('geo.fenetreDesactiver.fin'),
      ].join(' ')
    : ''
  return (
    <FenetreConfirmation
      ouverte={!!lieu}
      onFermer={onFermer}
      titre={lieu ? t('geo.fenetreDesactiver.titre', { nom: lieu.nom }) : ''}
      texte={texte}
      libelleValider={t('geo.fenetreDesactiver.valider')}
      onValider={onValider}
    />
  )
}
