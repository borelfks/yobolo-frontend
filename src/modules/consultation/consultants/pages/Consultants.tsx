import { useTranslation } from 'react-i18next'
import { Briefcase, Building2, Coins, Languages, Layers, MapPin, Video } from 'lucide-react'
import { useConsultants, type ConsultantResume } from '@/data/hooks'
import { FiltresConsultation, type RubriqueCases } from '@/modules/consultation/consultants/components/FiltresConsultation'
import { SqueletteConsultants, VignetteConsultant, VignetteFormation } from '@/modules/consultation/consultants/components/Vignettes'
import { useDisponibilites } from '@/modules/consultation/consultants/hooks/useDisponibilites'
import {
  FILTRES_CONSULTANTS,
  FILTRES_FORMATIONS,
  PAR_PAGE_CONSULTANTS,
  TRANCHES_PRIX,
  TRIS_CONSULTANTS,
  texteConsultant,
  texteFormation,
  trierConsultants,
  valeursConsultant,
  valeursFormation,
  type FiltreConsultant,
  type FiltreFormation,
  type FormationConsultant,
} from '@/modules/consultation/consultants/consultantsListing'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { BarreFiltres, ChampFiltre, type FiltreBarre, type GroupeFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { EnteteListe, RangeePilules } from '@/modules/ecole/etablissements/components/liste/EnteteListe'
import { FiltreBascule, FiltreListe } from '@/modules/ecole/etablissements/components/liste/FiltreListe'
import { MiseEnPageVue } from '@/modules/ecole/etablissements/components/liste/Vues'
import { BarreResultats, PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { SquelettePageListe } from '@/modules/ecole/etablissements/components/Vignette'
import { lireSelection, optionsDuFiltre, parmi, passeFiltres } from '@/modules/ecole/etablissements/schoolListing'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { FORMATS_FORMATION, MODES_INTERVENTION, TYPES_SERVICE } from '@/shared/utils/consultation'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'

/** L'ordre des rubriques de « Affiner les résultats » (image du client) : Type de service, Mode d’intervention, puis les autres. */
const ORDRE_RUBRIQUES: string[] = ['type', 'format', 'mode', 'domaine', 'langue', 'prix']

/**
 * « Consultation » (canevas, page 4) : trouver un consultant vérifié par YIBOLO
 * ou une formation. Le gabarit des listes d'écoles : les deux vues en pilules ;
 * les filtres organisés comme l'image du client (2026-12-23), sur le modèle des
 * auto-écoles : en haut, la recherche, Localisation, Type de service (Type de
 * formation dans la vue Formations) et Mode d’intervention ; à gauche,
 * « Affiner les résultats » : région et ville, puis les rubriques à cocher
 * (Type de service, Mode d’intervention, Domaine, Langue, Prix) et
 * « Disponible cette semaine » (prochain créneau libre calculé). Le nombre et
 * le tri, la pagination. Tout est dans l'adresse.
 */
export function Consultants() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SquelettePageListe liste={<SqueletteConsultants />} />}>
        <Liste />
      </ChargementDonnees>
    </div>
  )
}

function Liste() {
  const { t } = useTranslation('consultation', { keyPrefix: 'liste' })
  const { t: tr } = useTranslation('consultation')
  const { t: tc } = useTranslation()
  const consultants = useConsultants()
  const disponibilite = useDisponibilites()
  const [params, setParams] = useParametresRecherche()
  const vue = params.get('vue') === 'formations' ? 'formations' : 'consultants'
  const filtres: readonly (FiltreConsultant | FiltreFormation)[] = vue === 'formations' ? FILTRES_FORMATIONS : FILTRES_CONSULTANTS
  const selC = lireSelection(params, FILTRES_CONSULTANTS)
  const selF = lireSelection(params, FILTRES_FORMATIONS)
  const selection: Record<string, string[]> = vue === 'formations' ? selF : selC
  const qBrut = params.get('q') ?? ''
  const q = qBrut.trim().toLowerCase()
  const tri = parmi(params.get('tri'), TRIS_CONSULTANTS)
  // « Disponible cette semaine » : un créneau libre aujourd'hui ou d'ici dimanche.
  const dispoSemaine = params.get('dispo') === 'semaine'
  const disponible = (c: ConsultantResume) => {
    const d = disponibilite(c.id)
    return d === 'aujourdhui' || d === 'semaine'
  }
  const formations: FormationConsultant[] = consultants.flatMap((c) => c.services.filter((s) => s.type === 'formation').map((s) => ({ s, c })))

  // Vue Consultants
  const passeC = (c: ConsultantResume, sauf?: FiltreConsultant) => passeFiltres((f) => valeursConsultant(c, f), selC, FILTRES_CONSULTANTS, sauf) && (!q || texteConsultant(c).includes(q)) && (!dispoSemaine || disponible(c))
  // Vue Formations
  const passeF = (x: FormationConsultant, sauf?: FiltreFormation) => passeFiltres((f) => valeursFormation(x, f), selF, FILTRES_FORMATIONS, sauf) && (!q || texteFormation(x).includes(q)) && (!dispoSemaine || disponible(x.c))
  const listeC = trierConsultants(
    consultants.filter((c) => passeC(c)),
    tri,
  )
  const listeF = formations.filter((x) => passeF(x)).toSorted((a, b) => (tri === 'nom' ? a.s.titre.localeCompare(b.s.titre) : b.c.note - a.c.note || a.s.titre.localeCompare(b.s.titre)))
  const nombre = vue === 'formations' ? listeF.length : listeC.length
  const page = Number(params.get('page') ?? 1)
  const paginee = vue === 'formations' ? pageDe(listeF, page, PAR_PAGE_CONSULTANTS) : pageDe(listeC, page, PAR_PAGE_CONSULTANTS)
  const resultats = t(`resultats.${vue}`, { count: nombre })

  const modifier = (maj: (p: URLSearchParams) => void) =>
    setParams((p) => {
      maj(p)
      p.delete('page')
      return p
    })
  const cocher = (f: string, valeurs: string[]) =>
    modifier((p) => {
      p.delete(f)
      valeurs.forEach((v) => p.append(f, v))
    })
  const toutEffacer = () => modifier((p) => [...FILTRES_CONSULTANTS, ...FILTRES_FORMATIONS, 'q', 'dispo'].forEach((k) => p.delete(k)))
  const aFiltres = filtres.some((f) => (selection[f] ?? []).length > 0) || !!q || dispoSemaine

  const choisir = (f: string, valeur: string) => modifier((p) => (valeur ? p.set(f, valeur) : p.delete(f)))
  const libelle = (f: FiltreConsultant | FiltreFormation, v: string) =>
    f === 'type'
      ? tc(`consultation.typesServicePluriel.${v as (typeof TYPES_SERVICE)[number]}`)
      : f === 'format'
        ? tc(`consultation.formats.${v as (typeof FORMATS_FORMATION)[number]}`)
        : f === 'mode'
          ? tc(`consultation.modesCourts.${v as (typeof MODES_INTERVENTION)[number]}`)
          : f === 'prix'
            ? t(`prix.${v as (typeof TRANCHES_PRIX)[number]}`)
            : v
  const ORDRES: Partial<Record<FiltreConsultant | FiltreFormation, readonly string[]>> = { type: TYPES_SERVICE, format: FORMATS_FORMATION, mode: MODES_INTERVENTION, prix: TRANCHES_PRIX }
  const options = (f: FiltreConsultant | FiltreFormation) => {
    const brutes =
      vue === 'formations' ? optionsDuFiltre(formations, f as FiltreFormation, valeursFormation, (x) => passeF(x, f as FiltreFormation)) : optionsDuFiltre(consultants, f as FiltreConsultant, valeursConsultant, (c) => passeC(c, f as FiltreConsultant))
    const ordre = ORDRES[f]
    return brutes.map((o) => ({ ...o, libelle: libelle(f, o.valeur) })).sort((a, b) => (ordre ? ordre.indexOf(a.valeur) - ordre.indexOf(b.valeur) : b.nombre - a.nombre || a.libelle.localeCompare(b.libelle)))
  }
  const versVue = (v: 'consultants' | 'formations') => (v === 'formations' ? ROUTES.consultationFormations : ROUTES.consultation)

  // « Localisation » de la barre : les villes, rangées par région.
  const regionDeVille = new Map(consultants.map((c) => [c.ville, c.region ?? '']))
  const villes = options('ville')
  const parRegion: GroupeFiltre[] = [...new Set(villes.map((o) => regionDeVille.get(o.valeur) ?? ''))]
    .toSorted((a, b) => (a ? (b ? a.localeCompare(b) : -1) : 1))
    .map((r) => ({ titre: r || undefined, options: villes.filter((o) => (regionDeVille.get(o.valeur) ?? '') === r) }))
  const typeService = vue === 'formations' ? 'format' : 'type'
  // Un choix fait dans la barre, ou plusieurs cochés à gauche (leurs libellés sous le titre).
  const champ = (f: FiltreConsultant | FiltreFormation, icone: FiltreBarre['icone'], libelleChamp: string, groupes: GroupeFiltre[]): FiltreBarre => {
    const coches = selection[f] ?? []
    return {
      cle: f,
      icone,
      libelle: libelleChamp,
      tous: t(`tous.${f === 'format' ? 'type' : (f as 'type' | 'mode' | 'region' | 'ville')}`),
      valeur: coches[0] ?? '',
      resume: coches.length > 1 ? coches.map((v) => libelle(f, v)).join(', ') : undefined,
      groupes,
      recherche: f === 'ville' || f === 'region' ? t(`chercher.${f}`) : undefined,
    }
  }
  const barre: FiltreBarre[] = [champ('ville', MapPin, t('affiner.localisation'), parRegion), champ(typeService, Layers, t(`filtres.${typeService}`), [{ options: options(typeService) }]), champ('mode', Video, t('filtres.mode'), [{ options: options('mode') }])]
  const localisation = (['region', 'ville'] as const).map((f) => {
    const c = champ(f, f === 'region' ? MapPin : Building2, t(`filtres.${f}`), f === 'region' ? [{ options: options('region') }] : parRegion)
    return <ChampFiltre key={f} icone={c.icone} libelle={c.libelle} tous={c.tous} valeur={c.valeur} groupes={c.groupes} recherche={c.recherche} resume={c.resume} onChange={(v) => choisir(f, v)} />
  })
  const icones = { type: Layers, format: Layers, mode: Video, domaine: Briefcase, langue: Languages, prix: Coins }
  const rubriques: RubriqueCases[] = filtres
    .filter((f): f is Exclude<FiltreConsultant | FiltreFormation, 'region' | 'ville'> => f !== 'region' && f !== 'ville')
    // L'ordre de l'image : Type de service, Mode d’intervention, puis les autres.
    .toSorted((a, b) => ORDRE_RUBRIQUES.indexOf(a) - ORDRE_RUBRIQUES.indexOf(b))
    .map((f) => ({ cle: f, titre: t(`filtres.${f}`), icone: icones[f], options: options(f), coches: selection[f] ?? [], defile: f === 'domaine' }))
  const dispo = { libelle: t('dispoSemaine'), actif: dispoSemaine, onChange: (on: boolean) => modifier((p) => (on ? p.set('dispo', 'semaine') : p.delete('dispo'))) }

  return (
    <>
      <Ariane items={[{ label: tr('ariane'), to: ROUTES.consultation }, { label: vue === 'formations' ? t('arianeFormations') : t('arianeConsultants') }]} />
      <EnteteListe
        titre={t('titre')}
        intro={t('intro')}
        pilulesAria={t('pilulesAria')}
        pilules={[
          { cle: 'consultants', vers: versVue('consultants'), libelle: t('pilules.consultants', { n: consultants.length }), actif: vue === 'consultants' },
          { cle: 'formations', vers: versVue('formations'), libelle: t('pilules.formations', { n: formations.length }), actif: vue === 'formations' },
        ]}
        recherche={<BarreFiltres key={vue} texte={qBrut} placeholder={t(`recherche.${vue}`)} filtres={barre} onTexte={(v) => choisir('q', v)} onFiltre={choisir} onEffacer={toutEffacer} actifs={aFiltres} />}
        filtres={
          // Sur téléphone, sans la colonne de gauche : les autres filtres en pilules.
          <RangeePilules className="lg:hidden">
            {filtres
              .filter((f) => f !== typeService && f !== 'mode' && f !== 'ville')
              .map((f) => (
                <FiltreListe key={f} titre={t(`filtres.${f}`)} options={options(f)} coches={selection[f] ?? []} onChange={(v) => cocher(f, v)} recherche={f === 'domaine' ? t('chercherDomaine') : undefined} resultats={resultats} />
              ))}
            <FiltreBascule libelle={dispo.libelle} actif={dispo.actif} onChange={dispo.onChange} />
          </RangeePilules>
        }
      />
      <MiseEnPageVue colonne={<FiltresConsultation localisation={localisation} rubriques={rubriques} dispo={dispo} onCocher={cocher} onReinitialiser={toutEffacer} />}>
        <BarreResultats
          texte={resultats}
          tri={{
            valeur: tri,
            options: TRIS_CONSULTANTS.map((v) => ({ valeur: v, libelle: t(`tris.${v}`) })),
            onChange: (v) => modifier((p) => (v === 'note' ? p.delete('tri') : p.set('tri', v))),
          }}
        />
        {nombre === 0 ? (
          <EmptyState
            titre={t(`vide.${vue}`)}
            className="rounded-none border-x-0 sm:rounded-lg sm:border-x"
            action={
              <Button variant="secondary" onClick={toutEffacer}>
                {t('reinitialiser')}
              </Button>
            }
          />
        ) : (
          <>
            <div className="flex flex-col gap-2.5 px-3 sm:px-0">
              {vue === 'formations'
                ? (paginee.elements as FormationConsultant[]).map((x) => <VignetteFormation key={x.s.id} s={x.s} c={x.c} />)
                : (paginee.elements as ConsultantResume[]).map((c) => <VignetteConsultant key={c.id} c={c} dispo={disponibilite(c.id)} />)}
            </div>
            <PaginationListe page={paginee.page} pages={paginee.pages} total={nombre} parPage={PAR_PAGE_CONSULTANTS} unite={t(`unite.${vue}`, { count: nombre })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
          </>
        )}
      </MiseEnPageVue>
    </>
  )
}
