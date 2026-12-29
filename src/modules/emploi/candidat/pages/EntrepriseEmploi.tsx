import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Briefcase, Globe, Info, Layers, Map as IconeCarte, MapPin, ShieldCheck } from 'lucide-react'
import { useEntreprise, useNomsDomaines, useOffresResumees, useRegions, useSuspendus } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauApercu, BoutonPartager, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { CarteOffreEntreprise } from '@/modules/emploi/candidat/components/CarteOffreEntreprise'
import { EnteteEntreprise } from '@/modules/emploi/candidat/components/EnteteEntreprise'
import { OpportunitesEntreprise } from '@/modules/emploi/candidat/components/OpportunitesEntreprise'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Encadre } from '@/shared/blocs/Formulaire'
import { RubriquesPliables } from '@/shared/blocs/RubriquesPliables'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import type { Entreprise, TypeContrat } from '@/shared/types'
import { CONTRATS } from '@/shared/utils/emploi'
import { lienCarte, lienDuPoint } from '@/shared/utils/liens'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La page d'une entreprise (image du client « Énergie Verte Cameroun »,
 * disposée comme elle le 2026-12-24) : sa bannière, puis son logo, son nom,
 * « Entreprise vérifiée », ses domaines et son lieu ; « Voir les offres » et
 * « Partager » ; À propos, Domaines d’activité, Localisation (l'adresse et
 * « Voir sur la carte », sans grande carte) ; puis ses offres en cours, filtrées par type (Emploi, Stage,
 * Contrat d’apprentissage). On y arrive depuis une offre. L'entreprise y voit
 * l'aperçu de sa propre page (« Voir ma page publique »), sans « Partager ».
 * `/opportunites` : « Toutes les opportunités de l’entreprise » (image du client).
 */
export function EntrepriseEmploi() {
  const { id = '', tab } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <EntrepriseOuIntrouvable id={id} opportunites={tab === 'opportunites'} />
      </ChargementDonnees>
    </div>
  )
}

/** Une entreprise inconnue, pas encore validée par YIBOLO ou suspendue : la page « introuvable » (sauf pour elle-même, en aperçu). */
function EntrepriseOuIntrouvable({ id, opportunites }: { id: string; opportunites: boolean }) {
  const { account } = useSession()
  const entreprise = useEntreprise(id)
  const suspendus = useSuspendus()
  const apercu = !!entreprise && account?.entrepriseId === entreprise.id
  if (!entreprise || (!apercu && (entreprise.statut !== 'Validée' || suspendus.has(entreprise.id)))) return <MessagePage type="404" />
  return <PageEntreprise entreprise={entreprise} apercu={apercu} opportunites={opportunites} />
}

function PageEntreprise({ entreprise: e, apercu, opportunites }: { entreprise: Entreprise; apercu: boolean; opportunites: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const { t: tl } = useTranslation('candidat', { keyPrefix: 'liste' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const noms = useNomsDomaines()(e.domaines)
  // Son pays : celui de sa région (« Cameroun »).
  const pays = useRegions().find((r) => r.nom === e.region)?.pays
  const [params, setParams] = useParametresRecherche()
  // Ses offres en cours, comme les candidats les voient (publiées, pas fermées, pas masquées par YIBOLO).
  const offres = useOffresResumees().filter((o) => o.entrepriseId === e.id)
  // Une vue de sa page, pour ses statistiques : celle d'une personne seulement (pas la sienne).
  useMesureALaVue(!apercu && account?.role === 'utilisateur' ? { type: 'vueEntreprise', etablissementId: e.id } : null, `entreprise-${e.id}`)
  const types = CONTRATS.filter((c) => offres.some((o) => o.contrat === c))
  const typeParam = params.get('type')
  const type = types.find((c) => c === typeParam)
  const visibles = offres.filter((o) => !type || o.contrat === type)
  const choisir = (v: string) =>
    setParams(
      (p) => {
        if (v && v !== 'toutes') p.set('type', v)
        else p.delete('type')
        return p
      },
      { replace: true },
    )
  const lieu = [e.quartier, e.ville].filter(Boolean).join(', ')
  const voirOffres = () => document.getElementById('offres-entreprise')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (opportunites) return <OpportunitesEntreprise entreprise={e} offres={offres} pays={pays} apercu={apercu} />

  return (
    <>
      {apercu && <BandeauApercu retour={ROUTES.entreprise.root} />}
      <Ariane items={[{ label: tl('ariane'), to: apercu ? undefined : ROUTES.emploi }, { label: e.nom }]} />
      <EnteteEntreprise
        entreprise={e}
        pays={pays}
        actions={
          <>
            <Button className="max-lg:flex-1" onClick={voirOffres}>
              <Briefcase aria-hidden />
              {t('voirOffres')}
            </Button>
            {!apercu && <BoutonPartager titre={e.nom} className="max-lg:flex-1" />}
          </>
        }
      />
      <RubriquesPliables
        rubriques={[
          ...(e.presentation ? [{ cle: 'apropos', icone: Info, titre: t('apropos'), contenu: <p className="text-sm leading-[1.6] [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{e.presentation}</p> }] : []),
          ...(noms.length > 0
            ? [
                {
                  cle: 'domaines',
                  icone: Layers,
                  titre: t('domaines'),
                  contenu: (
                    <div className="flex flex-wrap gap-1.5">
                      {noms.map((n) => (
                        <Badge key={n} variant="blue" className="h-auto min-h-6 max-w-full whitespace-normal">
                          {n}
                        </Badge>
                      ))}
                    </div>
                  ),
                },
              ]
            : []),
          {
            cle: 'localisation',
            icone: MapPin,
            titre: t('localisation'),
            contenu: (
              <>
                <p className="text-sm text-foreground-soft">{[e.adresse, lieu, e.region, pays].filter(Boolean).join(', ')}</p>
                {/* Comme l'image : l'adresse, sans grande carte ; la position choisie dans Profil › Coordonnées, sinon le quartier, s'ouvre dans Google Maps. */}
                {!apercu && (
                  <a href={e.position ? lienDuPoint(e.position) : lienCarte(`Quartier ${e.quartier}`, e.ville)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary no-underline hover:underline">
                    <IconeCarte className="size-4 shrink-0" aria-hidden />
                    {t('voirCarte')}
                  </a>
                )}
                {e.siteWeb && (
                  <a href={e.siteWeb.startsWith('http') ? e.siteWeb : `https://${e.siteWeb}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm font-bold [overflow-wrap:anywhere] text-primary">
                    <Globe className="size-4 shrink-0" aria-hidden />
                    {e.siteWeb}
                  </a>
                )}
              </>
            ),
          },
        ]}
      />
      <section id="offres-entreprise" aria-labelledby="titre-offres-entreprise" className="flex scroll-mt-24 flex-col gap-3 px-4 pt-2 sm:px-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="titre-offres-entreprise" className="text-titre-sm font-extrabold tracking-[-0.01em] text-foreground">
            {t('offres', { count: offres.length })}
          </h2>
          {types.length > 1 && (
            <ToggleGroup type="single" variant="outline" value={type ?? 'toutes'} onValueChange={(v) => v && choisir(v)} aria-label={t('typesAria')} className="flex-wrap">
              <ToggleGroupItem value="toutes">{t('toutes', { n: offres.length })}</ToggleGroupItem>
              {types.map((c: TypeContrat) => (
                <ToggleGroupItem key={c} value={c}>
                  {t('type', { libelle: tc(`emploi.contrats.${c}`), n: offres.filter((o) => o.contrat === c).length })}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        </div>
        {offres.length > 0 && (
          <Lien to={ROUTES.entrepriseEmploi(e.id, 'opportunites')} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary no-underline hover:underline">
            {t('voirOpportunites', { n: offres.length })}
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </Lien>
        )}
        {visibles.length === 0 ? (
          <EmptyState titre={t('aucune')} texte={t('aucuneTexte')} />
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((o) => (
              <CarteOffreEntreprise key={o.id} offre={o} />
            ))}
          </div>
        )}
        <Encadre ton="succes" icone={ShieldCheck}>
          {t('verifiees')}
        </Encadre>
      </section>
    </>
  )
}
