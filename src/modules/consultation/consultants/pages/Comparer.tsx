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
/** Les colonnes du tableau : les critères (ordinateur), puis un consultant par colonne. */
const COLONNES = { 1: 'sm:grid-cols-[200px_minmax(0,1fr)]', 2: 'sm:grid-cols-[200px_repeat(2,minmax(0,1fr))]', 3: 'sm:grid-cols-[200px_repeat(3,minmax(0,1fr))]' } as const

/**
 * « Comparer des consultants » (canevas, page 4) : 3 consultants au plus, côte
 * à côte, sur les critères cochés (domaines, expérience, tarif de départ,
 * disponibilité, modes, formations, avis, certifications, langues, ville) ;
 * « Choisir ce consultant » mène à « Demander une consultation » ; « Demander
 * un devis comparatif » envoie la même demande à tous. Les consultants sont
 * dans l'adresse (`?ids=`) ; on en ajoute depuis la page publique ou « Mes favoris ».
 * « Télécharger le comparatif (PDF) » imprime le tableau seul (date du jour) ;
 * « Partager » envoie le lien de la comparaison.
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
          {choisis.length > 0 && (
            <div data-imprimer="non" className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">
              <Button variant="outline" onClick={() => window.print()}>
                <Download aria-hidden /> {t('telecharger')}
              </Button>
              <BoutonPartager titre={t('titre')} />
            </div>
          )}
        </div>
        <div data-imprimer="non" className="flex flex-col gap-2">
          <b className="text-sm text-foreground">{t('aComparer', { n: choisis.length, max: MAX_DEVIS })}</b>
          <ul className="flex flex-wrap items-center gap-2">
            {choisis.map((c) => (
              <li key={c.id} className="flex items-center gap-2 rounded-full border border-border bg-muted py-1 pr-1 pl-1.5 text-sm font-semibold">
                <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-7 text-xs" />
                {c.nom}
                <Button variant="ghost" size="icon-sm" aria-label={t('retirer', { nom: c.nom })} onClick={() => aller(choisis.filter((x) => x.id !== c.id).map((x) => x.id))}>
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
            <div role="row" className={cn('grid grid-cols-1 gap-3 border-b border-border p-4', COLONNES[choisis.length as 1 | 2 | 3])}>
              <span role="columnheader" className="text-xs font-bold tracking-wide text-muted-foreground uppercase max-sm:sr-only">
                {t('critere')}
              </span>
              <div className={cn('grid gap-3 sm:contents', choisis.length === 1 ? 'grid-cols-1' : choisis.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
                {choisis.map((c) => (
                  <div key={c.id} role="columnheader" className="flex min-w-0 flex-col items-start gap-1.5">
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
            <div data-imprimer="non" role="row" className={cn('grid grid-cols-1 gap-3 p-4', COLONNES[choisis.length as 1 | 2 | 3])}>
              <span role="cell" className="max-sm:hidden" />
              {choisis.map((c) => (
                <div key={c.id} role="cell" className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-muted-foreground sm:hidden">{c.nom}</span>
                  {!moi(c) && (
                    <Button asChild size="md">
                      <Lien to={ROUTES.demander(c.id)}>{t('choisir')}</Lien>
                    </Button>
                  )}
                  <Button asChild variant="secondary" size="md">
                    <Lien to={ROUTES.consultant(c.id, 'services')}>{t('services')}</Lien>
                  </Button>
                </div>
              ))}
            </div>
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

/** Une ligne du tableau : le critère, puis la valeur de chaque consultant. */
function Ligne({ libelle, nombre, children }: { libelle: string; nombre: number; children: ReactNode }) {
  return (
    <div role="row" className={cn('grid grid-cols-1 gap-2 border-b border-border px-4 py-3 sm:gap-3', COLONNES[nombre as 1 | 2 | 3])}>
      <span role="rowheader" className="text-sm font-bold text-foreground">
        {libelle}
      </span>
      {children}
    </div>
  )
}

/** Une valeur ; sur téléphone, le nom du consultant la précède. */
function Cellule({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div role="cell" className="flex min-w-0 flex-col gap-0.5 text-sm break-words text-foreground-soft max-sm:border-l-2 max-sm:border-border max-sm:pl-2.5">
      <span className="text-xs font-semibold text-muted-foreground sm:hidden">{nom}</span>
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
