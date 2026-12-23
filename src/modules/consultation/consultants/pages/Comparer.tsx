import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { Download, Scale, X } from 'lucide-react'
import { useConsultants, type ConsultantResume } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { modesDuConsultant } from '@/modules/consultation/consultants/consultantsListing'
import { MAX_DEVIS } from '@/modules/consultation/consultants/consultantsDevis'
import { useDisponibilites } from '@/modules/consultation/consultants/hooks/useDisponibilites'
import { Ariane, NoteCourte } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { CaseACocher, Encadre, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { AnneesExperience } from '@/shared/utils/consultation'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

const CRITERES = ['domaines', 'experience', 'tarifs', 'disponibilite', 'modes', 'formations', 'avis', 'certifications', 'langues', 'ville'] as const
type Critere = (typeof CRITERES)[number]
/**
 * Les colonnes du tableau : sur ordinateur, les critères puis un consultant par
 * colonne ; sur téléphone, un consultant par colonne, le critère en titre sur
 * toute la largeur au-dessus de ses valeurs (comme un comparateur).
 */
const COLONNES = {
  1: 'grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)]',
  2: 'grid-cols-2 sm:grid-cols-[200px_repeat(2,minmax(0,1fr))]',
  3: 'grid-cols-3 sm:grid-cols-[200px_repeat(3,minmax(0,1fr))]',
} as const

/**
 * « Comparer des consultants » (canevas, page 4) : 3 consultants au plus, côte
 * à côte, sur les critères cochés (domaines, expérience, tarif de départ,
 * disponibilité, modes, formations, avis, certifications, langues, ville) ;
 * « Choisir ce consultant » mène à « Demander une consultation » ; « Demander
 * un devis comparatif » envoie la même demande à tous. Les consultants sont
 * dans l'adresse (`?ids=`) ; on en ajoute depuis la page publique ou « Mes favoris ».
 * En bas du comparatif, « Télécharger le comparatif (PDF) » imprime le tableau
 * seul (date du jour) et « Partager » envoie le lien de la comparaison. Sur
 * téléphone, les consultants restent en colonnes (un comparateur).
 */
export function Comparer() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Comparaison />
      </ChargementDonnees>
    </div>
  )
}

function Comparaison() {
  const { t } = useTranslation('consultation', { keyPrefix: 'comparer' })
  const { t: tr } = useTranslation('consultation')
  const { account } = useSession()
  const [params] = useParametresRecherche()
  const navigate = useNavigate()
  const tous = useConsultants()
  const disponibilite = useDisponibilites()
  const [coches, setCoches] = useState<Critere[]>([...CRITERES])
  // La date du comparatif téléchargé, fixée à l'ouverture de la page.
  const [maintenant] = useState(() => new Date())
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean)
  const choisis = ids.flatMap((id) => tous.filter((c) => c.id === id)).slice(0, MAX_DEVIS)
  const aller = (suite: string[]) => void navigate({ href: ROUTES.comparer(suite), replace: true })
  const autres = tous.filter((c) => !choisis.some((x) => x.id === c.id) && c.id !== account?.consultantId)
  const moi = (c: ConsultantResume) => c.id === account?.consultantId

  return (
    <>
      <div data-imprimer="non">
        <Ariane items={[{ label: tr('ariane'), to: ROUTES.consultation }, { label: t('titre') }]} />
      </div>
      <Carte className="gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h1>
            <p className="text-sm text-muted-foreground print:hidden">{t('sousTitre')}</p>
            <p className="hidden text-sm text-muted-foreground print:block">{t('etabliLe', { date: formaterDate(maintenant, 'longue') })}</p>
          </div>
        </div>
        <div data-imprimer="non" className="flex flex-col gap-2">
          <b className="text-sm text-foreground">{t('aComparer', { n: choisis.length, max: MAX_DEVIS })}</b>
          <ul className="flex flex-wrap items-center gap-2">
            {choisis.map((c) => (
              // Sur téléphone, la bulle de sa photo seule, avec sa croix : tous sur une ligne.
              <li key={c.id} title={c.nom} className="relative flex items-center gap-2 text-sm font-semibold sm:rounded-full sm:border sm:border-border sm:bg-muted sm:py-1 sm:pr-1 sm:pl-1.5">
                <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-12 text-xs max-sm:border-2 max-sm:border-card max-sm:shadow-raised sm:size-7" />
                <span className="max-sm:sr-only">{c.nom}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('retirer', { nom: c.nom })}
                  onClick={() => aller(choisis.filter((x) => x.id !== c.id).map((x) => x.id))}
                  className="max-sm:absolute max-sm:-top-1.5 max-sm:-right-1.5 max-sm:size-6 max-sm:rounded-full max-sm:bg-card max-sm:shadow-thumb max-sm:after:absolute max-sm:after:-inset-2 max-sm:after:content-[''] max-sm:[&_svg]:size-3.5"
                >
                  <X />
                </Button>
              </li>
            ))}
            {choisis.length < MAX_DEVIS && autres.length > 0 && (
              <li className="w-full sm:w-72">
                <ListeDeroulante id="cmp-ajouter" valeur="" onChange={(v) => aller([...choisis.map((x) => x.id), v])} options={autres.map((c) => ({ value: c.id, label: c.titre ? `${c.nom} · ${c.titre}` : c.nom }))} placeholder={t('ajouter')} ariaLabel={t('ajouter')} />
              </li>
            )}
          </ul>
        </div>
        {choisis.length > 0 && (
          <fieldset data-imprimer="non" className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-bold text-foreground">{t('criteres')}</legend>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-5">
              {CRITERES.map((k) => (
                <CaseACocher key={k} label={t(`lignes.${k}`)} checked={coches.includes(k)} onCheckedChange={(v) => setCoches(CRITERES.filter((x) => (x === k ? v === true : coches.includes(x))))} />
              ))}
            </div>
          </fieldset>
        )}
      </Carte>

      {choisis.length === 0 ? (
        <EmptyState
          icone={Scale}
          titre={t('vide.titre')}
          texte={t('vide.texte')}
          action={
            <Button asChild>
              <Lien to={ROUTES.consultation}>{t('vide.voir')}</Lien>
            </Button>
          }
        />
      ) : (
        <Carte className="gap-0 p-0">
          <div role="table" aria-label={t('titre')} className="flex flex-col">
            <div role="row" className={cn('grid gap-3 border-b border-border p-4 max-sm:gap-2 max-sm:px-3', COLONNES[choisis.length as 1 | 2 | 3])}>
              <span role="columnheader" className="text-xs font-bold tracking-wide text-muted-foreground uppercase max-sm:sr-only">
                {t('critere')}
              </span>
              <div className="contents">
                {choisis.map((c) => (
                  <div key={c.id} role="columnheader" className="flex min-w-0 flex-col items-start gap-1.5 max-sm:items-center max-sm:text-center">
                    <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-10 text-sm sm:size-12" />
                    <Lien to={ROUTES.consultant(c.id)} className="text-sm font-extrabold break-words text-foreground hover:text-primary hover:underline">
                      {c.nom}
                    </Lien>
                    {c.titre && <span className="text-xs break-words text-muted-foreground">{c.titre}</span>}
                  </div>
                ))}
              </div>
            </div>
            {CRITERES.filter((k) => coches.includes(k)).map((k) => (
              <Ligne key={k} libelle={t(`lignes.${k}`)} nombre={choisis.length}>
                {choisis.map((c) => (
                  <Cellule key={c.id} nom={c.nom}>
                    <Valeur c={c} critere={k} dispo={disponibilite(c.id)} />
                  </Cellule>
                ))}
              </Ligne>
            ))}
            <div data-imprimer="non" role="row" className={cn('grid gap-3 p-4 max-sm:gap-2 max-sm:px-3', COLONNES[choisis.length as 1 | 2 | 3])}>
              <span role="cell" className="max-sm:hidden" />
              {choisis.map((c) => (
                // Sur téléphone, les boutons dans la colonne du consultant : leur texte passe à la ligne.
                <div key={c.id} role="cell" className="flex min-w-0 flex-col gap-2 max-sm:*:h-auto max-sm:*:min-h-9 max-sm:*:px-2 max-sm:*:py-1.5 max-sm:*:text-center max-sm:*:leading-tight max-sm:*:whitespace-normal">
                  {!moi(c) && (
                    <Button asChild size="md">
                      <Lien to={ROUTES.demander(c.id)} aria-label={t('choisirNom', { nom: c.nom })}>
                        <span className="max-sm:hidden">{t('choisir')}</span>
                        <span className="sm:hidden">{t('choisirCourt')}</span>
                      </Lien>
                    </Button>
                  )}
                  <Button asChild variant="secondary" size="md">
                    <Lien to={ROUTES.consultant(c.id, 'services')} aria-label={t('servicesNom', { nom: c.nom })}>
                      <span className="max-sm:hidden">{t('services')}</span>
                      <span className="sm:hidden">{t('servicesCourt')}</span>
                    </Lien>
                  </Button>
                </div>
              ))}
            </div>
          </div>
          {/* En bas du comparatif (demande du 2026-12-23 : pas en haut de la page). */}
          <div data-imprimer="non" className="flex flex-wrap justify-end gap-2 border-t border-border p-4 max-sm:px-3 max-sm:*:flex-1">
            <Button variant="outline" onClick={() => window.print()}>
              <Download aria-hidden /> {t('telecharger')}
            </Button>
            <BoutonPartager titre={t('titre')} />
          </div>
        </Carte>
      )}

      {choisis.length > 0 && (
        <div data-imprimer="non">
          <Carte className="gap-3 p-5">
            <TitreCarte className="text-base">{t('devis.titre')}</TitreCarte>
            <Encadre ton="info">{t('devis.texte', { count: choisis.filter((c) => !moi(c)).length })}</Encadre>
            <Button asChild className="self-start">
              <Lien to={ROUTES.devisComparatif(choisis.filter((c) => !moi(c)).map((c) => c.id))}>{t('devis.bouton')}</Lien>
            </Button>
          </Carte>
        </div>
      )}
    </>
  )
}

/** Une ligne du tableau : le critère (sur téléphone, en titre sur toute la largeur), puis la valeur de chaque consultant. */
function Ligne({ libelle, nombre, children }: { libelle: string; nombre: number; children: ReactNode }) {
  return (
    <div role="row" className={cn('grid gap-x-2 gap-y-1.5 border-b border-border px-3 py-3 sm:gap-3 sm:px-4', COLONNES[nombre as 1 | 2 | 3])}>
      <span role="rowheader" className="col-span-full text-sm font-bold text-foreground sm:col-span-1">
        {libelle}
      </span>
      {children}
    </div>
  )
}

/** Une valeur, dans la colonne de son consultant (son nom pour les lecteurs d'écran sur téléphone). */
function Cellule({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div role="cell" className="flex min-w-0 flex-col gap-0.5 text-sm break-words text-foreground-soft max-sm:text-meta">
      <span className="sr-only sm:hidden">{nom}</span>
      {children}
    </div>
  )
}

/** La valeur d'un critère pour un consultant (« — » s'il n'en a pas). */
function Valeur({ c, critere, dispo }: { c: ConsultantResume; critere: Critere; dispo?: string }) {
  const { t } = useTranslation('consultation')
  const { t: tc } = useTranslation()
  const formations = c.services.filter((s) => s.type === 'formation').map((s) => s.titre)
  const texte = (() => {
    switch (critere) {
      case 'domaines':
        return c.domainesNoms.join(', ')
      case 'experience':
        return c.experience ? tc(`consultation.experiences.${c.experience as AnneesExperience}`) : ''
      case 'tarifs':
        return c.prixMin ? fcfa(c.prixMin) : ''
      case 'disponibilite':
        return dispo ? t(`vignette.dispo.${dispo as 'semaine'}`) : ''
      case 'modes':
        return modesDuConsultant(c)
          .map((m) => tc(`consultation.modesCourts.${m}`))
          .join(', ')
      case 'formations':
        return formations.join(', ')
      case 'certifications':
        return (c.diplomes ?? []).map((d) => d.intitule).join(', ')
      case 'langues':
        return (c.langues ?? []).join(', ')
      case 'ville':
        return c.ville
      default:
        return null
    }
  })()
  if (critere === 'avis') return <NoteCourte note={c.note} nbAvis={c.nbAvis} />
  return <span>{texte || '—'}</span>
}
