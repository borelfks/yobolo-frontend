import { useTranslation } from 'react-i18next'
import { useNomsDomaines, useTalents } from '@/data/hooks'
import { EnteteListe, RangeePilules } from '@/modules/ecole/etablissements/components/liste/EnteteListe'
import { FiltreBascule, FiltreListe } from '@/modules/ecole/etablissements/components/liste/FiltreListe'
import { RechercheListe } from '@/modules/ecole/etablissements/components/liste/RechercheListe'
import { BarreResultats, PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { GrilleVignettes, SquelettePageListe } from '@/modules/ecole/etablissements/components/Vignette'
import { lireSelection, optionsDuFiltre, parmi, passeFiltres } from '@/modules/ecole/etablissements/schoolListing'
import { VignetteTalent } from '@/modules/emploi/espace-entreprise/components/talents/VignetteTalent'
import { DISPOS, dispoDe, FILTRES_TALENTS, PAR_PAGE_TALENTS, texteTalent, TRIS_TALENTS, trierTalents, valeursTalent, type FiltreTalent } from '@/modules/emploi/espace-entreprise/entrepriseTalents'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Lien } from '@/shared/ui/Lien'
import { Sparkles } from 'lucide-react'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { EmptyState } from '@/shared/blocs/Etats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { CONTRATS, EXPERIENCES, NIVEAUX_ETUDES } from '@/shared/utils/emploi'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

/**
 * Les talents (canevas « Talents ») : les profils professionnels validés par
 * YIBOLO et visibles, dans le gabarit des listes : disponibilité en pilules,
 * recherche, filtres (domaine, niveau, expérience, contrat, région, ville,
 * permis), tri et pagination, dans l'adresse.
 */
export function Talents() {
  return (
    <ChargementDonnees fallback={<SquelettePageListe />}>
      <ListeTalents />
    </ChargementDonnees>
  )
}

const ORDRES: Partial<Record<FiltreTalent, readonly string[]>> = { niveau: NIVEAUX_ETUDES, experience: EXPERIENCES, contrat: CONTRATS }

function ListeTalents() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents' })
  const { t: tc } = useTranslation()
  const noms = useNomsDomaines()
  const tous = useTalents().map((x) => ({ ...x, domainesNoms: noms(x.profil.domaines) }))
  const [params, setParams] = useParametresRecherche()
  const { offres } = useMonEntreprise()
  const selection = lireSelection(params, FILTRES_TALENTS)
  const dispo = DISPOS.find((d) => d === params.get('dispo'))
  const permis = params.get('permis') === '1'
  const qBrut = params.get('q') ?? ''
  const q = qBrut.trim().toLowerCase()
  const tri = parmi(params.get('tri'), TRIS_TALENTS)

  type Ligne = (typeof tous)[number]
  const passe = (x: Ligne, sauf?: FiltreTalent) => passeFiltres((f) => valeursTalent(x, f), selection, FILTRES_TALENTS, sauf) && (!permis || x.profil.permis.length > 0) && (!q || texteTalent(x).includes(q))
  // Venu de « Profils suggérés par YIBOLO » : sans les talents qui ne veulent pas être suggérés (2026-12-29).
  const suggeres = params.get('offre') ? tous.filter((x) => x.profil.visibilite.suggere !== false) : tous
  const deLaDispo = suggeres.filter((x) => !dispo || dispoDe(x) === dispo)
  const liste = trierTalents(
    deLaDispo.filter((x) => passe(x)),
    tri,
  )
  const { page, pages, elements } = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE_TALENTS)
  const resultats = t('resultats', { count: liste.length })

  const modifier = (maj: (p: URLSearchParams) => void) =>
    setParams((p) => {
      maj(p)
      p.delete('page')
      return p
    })
  const cocher = (f: FiltreTalent, valeurs: string[]) =>
    modifier((p) => {
      p.delete(f)
      valeurs.forEach((v) => p.append(f, v))
    })
  const toutEffacer = () => modifier((p) => [...FILTRES_TALENTS, 'permis', 'q', 'offre'].forEach((k) => p.delete(k)))
  const suggestion = offres.find((o) => o.id === params.get('offre'))
  const aFiltres = FILTRES_TALENTS.some((f) => selection[f].length > 0) || permis || !!q
  const libelle = (f: FiltreTalent, v: string) =>
    f === 'niveau' ? tc(`emploi.niveaux.${v as (typeof NIVEAUX_ETUDES)[number]}`) : f === 'experience' ? tc(`emploi.experiences.${v as (typeof EXPERIENCES)[number]}`) : f === 'contrat' ? tc(`emploi.contrats.${v as (typeof CONTRATS)[number]}`) : v
  const motsDomaine = useMotsClesDomaines()
  const options = (f: FiltreTalent) => {
    const ordre = ORDRES[f]
    return optionsDuFiltre(deLaDispo, f, valeursTalent, (x) => passe(x, f))
      .map((o) => ({ ...o, libelle: libelle(f, o.valeur), motsCles: f === 'domaine' ? motsDomaine(o.valeur) : undefined }))
      .sort((a, b) => (ordre ? ordre.indexOf(a.valeur) - ordre.indexOf(b.valeur) : b.nombre - a.nombre || a.libelle.localeCompare(b.libelle)))
  }
  const versDispo = (d?: string) => {
    const p = new URLSearchParams(params)
    p.delete('page')
    if (d) p.set('dispo', d)
    else p.delete('dispo')
    const s = p.toString()
    return s ? `${ROUTES.entreprise.talents}?${s}` : ROUTES.entreprise.talents
  }

  return (
    <div className="flex flex-col gap-2 sm:gap-3">
      <EnteteListe
        titre={t('titre')}
        intro={t('intro')}
        pilulesAria={t('pilulesAria')}
        pilules={[
          { cle: 'tous', vers: versDispo(), libelle: t('tous', { n: tous.length }), actif: !dispo },
          { cle: 'disponibles', vers: versDispo('disponibles'), libelle: t('disponibles', { n: tous.filter((x) => dispoDe(x) === 'disponibles').length }), actif: dispo === 'disponibles' },
          { cle: 'ecoute', vers: versDispo('ecoute'), libelle: t('ecoute', { n: tous.filter((x) => dispoDe(x) === 'ecoute').length }), actif: dispo === 'ecoute' },
        ]}
        recherche={<RechercheListe key={qBrut} valeur={qBrut} placeholder={t('recherche')} bouton={t('rechercher')} onRecherche={(v) => modifier((p) => (v ? p.set('q', v) : p.delete('q')))} />}
        filtres={
          <RangeePilules>
            {FILTRES_TALENTS.map((f) => (
              <FiltreListe
                key={f}
                titre={t(`filtres.${f}`)}
                options={options(f)}
                coches={selection[f]}
                onChange={(v) => cocher(f, v)}
                recherche={f === 'domaine' || f === 'region' || f === 'ville' ? t(`chercher.${f}`) : undefined}
                resultats={resultats}
              />
            ))}
            <FiltreBascule libelle={t('permis')} actif={permis} onChange={(on) => modifier((p) => (on ? p.set('permis', '1') : p.delete('permis')))} />
            {aFiltres && (
              <Button variant="link" className="flex-none px-1.5" onClick={toutEffacer}>
                {t('toutEffacer')}
              </Button>
            )}
          </RangeePilules>
        }
      />
      {/* Venu de « Profils suggérés par YIBOLO » : l'offre pour laquelle les filtres sont posés. */}
      {suggestion && (
        <Encadre ton="info" icone={Sparkles} className="max-sm:mx-3">
          {t('suggestion', { offre: suggestion.titre })}{' '}
          <Lien to={ROUTES.entreprise.candidatures(suggestion.id)} className="font-bold whitespace-nowrap text-primary">
            {t('suggestionCandidatures')}
          </Lien>
        </Encadre>
      )}
      <BarreResultats
        texte={resultats}
        tri={{
          valeur: tri,
          options: TRIS_TALENTS.map((v) => ({ valeur: v, libelle: t(`tris.${v}`) })),
          onChange: (v) => modifier((p) => (v === 'notes' ? p.delete('tri') : p.set('tri', v))),
        }}
      />
      {liste.length === 0 ? (
        <EmptyState
          titre={t('vide')}
          className="rounded-none border-x-0 sm:rounded-lg sm:border-x"
          action={
            <Button variant="secondary" onClick={toutEffacer}>
              {t('reinitialiser')}
            </Button>
          }
        />
      ) : (
        <>
          <GrilleVignettes className="lg:grid-cols-3">
            {elements.map((x) => (
              <VignetteTalent key={x.compte.id} talent={x} />
            ))}
          </GrilleVignettes>
          <PaginationListe page={page} pages={pages} total={liste.length} parPage={PAR_PAGE_TALENTS} unite={t('unite', { count: liste.length })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
        </>
      )}
    </div>
  )
}
