import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Building2, Car, GraduationCap, Languages, LayoutGrid, MapPin, Search, Users, type LucideIcon } from 'lucide-react'
import { EmptyState } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { cn } from '@/shared/utils/cn'
import { ROUTES } from '@/shared/utils/routes'
import { CartesLiens, type CarteLien } from '@/modules/ecole/etablissements/components/liste/CartesLiens'
import { ChampFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { GENRES_ECOLE, type EcoleResumee, type GenreEcole, type Lieu, type LieuxEcoles } from '@/modules/ecole/etablissements/schoolListing'

/** Chaque carte de type : son icône, sa teinte et la page de sa liste. */
const TYPES: Record<GenreEcole, { icone: LucideIcon; pastille: string; vers: string }> = {
  ipes: { icone: GraduationCap, pastille: 'bg-primary-tint text-primary', vers: ROUTES.schoolType('ipes') },
  cfp: { icone: Users, pastille: 'bg-tone-violet-soft text-tone-violet', vers: ROUTES.schoolType('cfp') },
  'centres-linguistiques': { icone: Languages, pastille: 'bg-tone-pink-soft text-tone-pink', vers: ROUTES.schoolType('centres-linguistiques') },
  auto: { icone: Car, pastille: 'bg-tone-orange-soft text-tone-orange', vers: ROUTES.drivingSchools },
  autres: { icone: LayoutGrid, pastille: 'bg-tone-teal-soft text-tone-teal', vers: ROUTES.schoolType('autres') },
}

/**
 * Les cartes des types en haut de la page École (maquette, page 4 ; demande
 * du 2026-12-19) : « Toutes les écoles » (la page même, en bleu), puis IPES,
 * CFP, Centres linguistiques, Auto-écoles, Autres, avec leur nombre (calculé) ;
 * chacune mène à la liste de son type (`CartesLiens`).
 */
export function TypesEcole({ nombres, total }: { nombres: Record<GenreEcole, number>; total: number }) {
  const { t } = useTranslation('schools')
  const cartes: CarteLien[] = [
    { cle: 'toutes', libelle: t('ecole.toutes'), nombre: total, icone: Building2, pastille: '', vers: ROUTES.schools, actif: true },
    ...GENRES_ECOLE.map((g) => ({ cle: g, libelle: t(`ecole.types.${g}`), nombre: nombres[g], ...TYPES[g], actif: false })),
  ]
  return <CartesLiens cartes={cartes} aria={t('ecole.typesAria')} className="pt-3 sm:pt-0" />
}

/** Le libellé d'un lieu dans la langue des données (« Bastos, Yaoundé »). */
function nomDuLieu(l: Lieu) {
  return l.nature === 'r' ? l.region : l.nature === 'v' ? l.ville : `${l.quartier}, ${l.ville}`
}

/** Les choix de la recherche de la page École (tous dans l'adresse). */
export type ChoixEcole = { q: string; lieu: string; type: GenreEcole | '' }

/**
 * La recherche de la page École, comme sur la maquette mais dans le style de
 * l'application (demande du client du 2026-12-19) : « Que cherchez-vous ? »,
 * puis sur une ligne « Rechercher une école » (nom, formation, quartier,
 * permis), Localisation (région, ville, quartier), Type d'école et
 * « Rechercher ». Le texte filtre en direct ; les listes aussi.
 */
export function RechercheEcole({ choix, lieux, nombres, onChange }: { choix: ChoixEcole; lieux: LieuxEcoles; nombres: Record<GenreEcole, number>; onChange: (cle: keyof ChoixEcole, valeur: string) => void }) {
  const { t } = useTranslation('schools')
  const [texte, setTexte] = useState(choix.q)
  const [qPrecedent, setQPrecedent] = useState(choix.q)
  // La recherche a changé ailleurs (« Effacer la recherche », retour arrière) : le champ suit.
  if (choix.q !== qPrecedent) {
    setQPrecedent(choix.q)
    if (choix.q !== texte) setTexte(choix.q)
  }
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        onChange('q', texte.trim())
      }}
      className="flex flex-wrap gap-2.5 border-b border-border bg-card px-4 py-3.5 sm:rounded-lg sm:border sm:p-4"
    >
      <b className="flex-[1_1_100%] text-xl font-bold text-foreground">{t('ecole.titreRecherche')}</b>
      <label className="flex h-12 min-w-0 flex-[1_1_100%] items-center gap-2.5 rounded-sm border border-input bg-card px-3.5 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring lg:flex-[1.3_1_0]">
        <Search className="size-5 shrink-0" strokeWidth={2.2} aria-hidden />
        <Input
          type="search"
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value)
            onChange('q', e.target.value)
          }}
          aria-label={t('ecole.recherche')}
          placeholder={t('ecole.recherche')}
          className="h-auto border-0 bg-transparent px-0 focus-visible:outline-none"
        />
      </label>
      <ChampFiltre
        icone={MapPin}
        libelle={t('ecole.listes.lieu')}
        tous={t('ecole.partout')}
        aide={t('ecole.localisationAide')}
        valeur={choix.lieu}
        recherche={t('ecole.chercherLieu')}
        groupes={(['regions', 'villes', 'quartiers'] as const).map((g) => ({ titre: t(`ecole.groupesLieux.${g}`), options: lieux[g].map((l) => ({ valeur: l.valeur, libelle: nomDuLieu(l.lieu), nombre: l.nombre })) }))}
        onChange={(v) => onChange('lieu', v)}
        className="flex-[1_1_100%] sm:flex-[1_1_0]"
      />
      <ChampFiltre
        icone={GraduationCap}
        libelle={t('ecole.listes.type')}
        tous={t('ecole.tous.type')}
        aide={t('ecole.typeAide')}
        valeur={choix.type}
        groupes={[{ options: GENRES_ECOLE.map((g) => ({ valeur: g, libelle: t(`ecole.titres.${g}`), nombre: nombres[g] })) }]}
        onChange={(v) => onChange('type', v)}
        className="flex-[1_1_100%] sm:flex-[1_1_0]"
      />
      <Button type="submit" size="lg" className="h-12 max-sm:w-full">
        <Search className="size-[18px]" strokeWidth={2.4} aria-hidden />
        {t('ecole.rechercher')}
      </Button>
    </form>
  )
}

/** Chaque carte reste 10 secondes à sa place, puis s'efface et une autre école apparaît. */
const DUREE_CARTE = 10000
/** Le temps que met une carte à s'effacer. */
const SORTIE = 400
/**
 * Les places changent l'une après l'autre, jamais ensemble (une toutes les
 * 2,5 s sur ordinateur), en quinconce : sur tablette, les deux places visibles
 * changent à 5 s d’écart ; sur téléphone, la seule visible toutes les 10 s.
 */
const ORDRE = [0, 2, 1, 3]
const PLACES = ORDRE.length

/**
 * La première rangée de la page École (demande du client, 2026-12-19 ; changée
 * le 2026-12-22) : 4 places (2 sur tablette, une sur téléphone) qui montrent les
 * meilleures écoles de chaque type. Rien ne défile : chaque carte reste 10 s,
 * s'efface et une autre école apparaît à sa place ; les places changent chacune
 * à son tour, jamais en même temps. Pas de flèches.
 * S'arrête au survol, au focus et au toucher ; rien ne change si « réduire les
 * animations » est demandé.
 */
export function CarrouselEcoles({ ecoles }: { ecoles: EcoleResumee[] }) {
  const { t } = useTranslation('schools')
  const [places, setPlaces] = useState(() => Array.from({ length: Math.min(PLACES, ecoles.length) }, (_, i) => i))
  const [sortante, setSortante] = useState<number | null>(null)
  const [survol, setSurvol] = useState(false)
  const [reduit] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const etat = useRef({ places, suivante: places.length, tour: 0 })
  const reprise = useRef<number | undefined>(undefined)
  const remplacement = useRef<number | undefined>(undefined)
  const enPause = survol || reduit

  useEffect(() => {
    if (enPause || ecoles.length <= PLACES) return
    const id = window.setInterval(() => {
      if (document.hidden) return
      const e = etat.current
      const place = ORDRE[e.tour++ % PLACES]
      setSortante(place)
      remplacement.current = window.setTimeout(() => {
        // L'école suivante qui n'est pas déjà montrée par une autre place.
        let n = e.suivante % ecoles.length
        while (e.places.includes(n)) n = (n + 1) % ecoles.length
        e.places = e.places.map((p, i) => (i === place ? n : p))
        e.suivante = n + 1
        setPlaces(e.places)
        setSortante(null)
      }, SORTIE)
    }, DUREE_CARTE / PLACES)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(remplacement.current)
      setSortante(null)
    }
  }, [enPause, ecoles.length])
  useEffect(() => () => window.clearTimeout(reprise.current), [])

  return (
    <section
      aria-roledescription={t('ecole.carrouselRole')}
      aria-label={t('ecole.carrousel')}
      className="grid gap-3 px-3 sm:grid-cols-2 sm:px-0 lg:grid-cols-4"
      onMouseEnter={() => setSurvol(true)}
      onMouseLeave={() => setSurvol(false)}
      onFocus={() => setSurvol(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSurvol(false)}
      onTouchStart={() => {
        window.clearTimeout(reprise.current)
        setSurvol(true)
      }}
      onTouchEnd={() => {
        reprise.current = window.setTimeout(() => setSurvol(false), DUREE_CARTE)
      }}
    >
      {places.map((n, place) => {
        const e = ecoles[n % ecoles.length]
        return (
          <div
            key={place}
            role="group"
            aria-roledescription={t('ecole.diapositive')}
            aria-label={t('ecole.position', { n: (n % ecoles.length) + 1, total: ecoles.length })}
            className={cn('flex transition-[opacity,scale] duration-400 *:flex-1 motion-reduce:transition-none', place === 1 && 'max-sm:hidden', place > 1 && 'max-lg:hidden', sortante === place && 'scale-95 opacity-0')}
          >
            <div key={`${e.genre}-${e.id}`} className="flex *:flex-1 animate-in duration-400 fade-in zoom-in-95 motion-reduce:animate-none">
              <VignetteEcole ecole={e} />
            </div>
          </div>
        )
      })}
    </section>
  )
}

/** Aucune école ne correspond à la recherche : « Effacer la recherche ». */
export function VideEcole({ titre, onEffacer }: { titre: string; onEffacer: () => void }) {
  const { t } = useTranslation('schools')
  return (
    <EmptyState
      icone={Search}
      titre={titre}
      className="rounded-none border-x-0 py-12 sm:rounded-lg sm:border-x"
      action={
        <Button variant="link" onClick={onEffacer}>
          {t('ecole.effacer')}
        </Button>
      }
    />
  )
}
