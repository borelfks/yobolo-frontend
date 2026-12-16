import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { isSameMonth, isToday, parseISO } from 'date-fns'
import { CalendarPlus, ChevronDown, Eye, GraduationCap, Search } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { LigneSession, SalleSession } from '@/modules/consultation/consultants/components/formations/BlocsFormation'
import { ListeFormations, RecuFormation, SalleFormationClient } from '@/modules/consultation/consultants/components/mes/FormationsClient'
import { useInscritsTexte } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { BandeauVerification, ConfirmerRetrait, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { FenetreSession } from '@/modules/consultation/espace-consultant/components/FenetreSession'
import { InscritsSession } from '@/modules/consultation/espace-consultant/components/InscritsSession'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BandeauChiffres, CartePro, MenuPlus, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import type { Expert, ServiceConsultant, SessionFormation } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { fcfa, num } from '@/shared/utils/format'
import { etatSession, fermerInscriptions, inscritsDe, peutRejoindreSession, placesPrises } from '@/shared/utils/formations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Sessions de formation » (rubrique de l'espace du consultant, demande du
 * 2026-12-16 : « je fais comment pour voir les inscrits et rejoindre le jour
 * J ? », « voir mon argent des formations », « le consultant aussi peut suivre
 * les formations »). Deux onglets :
 * - **Mes sessions** : celles qu'il donne, toutes ou celles d'une formation
 *   (`?formation=`, aussi l'ancienne adresse « Mes services › Sessions ») ;
 *   les chiffres (aujourd'hui, à venir, places prises, revenus nets et ce
 *   mois-ci), les revenus par formation, puis Aujourd'hui · À venir ·
 *   Terminées, chacune avec « Rejoindre la session » le jour prévu, ses
 *   inscrits, Fermer / Rouvrir les inscriptions ; « Publier une session ».
 * - **Formations suivies** (`/suivies`) : celles où il est inscrit (lui ou la
 *   personne de son espace), comme « Mes formations » ; il les rejoint ici.
 */
export function SessionsFormation() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Sessions />
    </ChargementDonnees>
  )
}

function Sessions() {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions' })
  const { id, onglet } = useParams({ strict: false }) as { id?: string; onglet?: string }
  const [params, setParams] = useParametresRecherche()
  const { account } = useSession()
  const moi = useMoiConsultant()
  const navigate = useNavigate()
  const services = useCollection('servicesConsultant').filter((s) => s.type === 'formation' && s.expertId === moi?.id)
  const sessions = useCollection('sessionsFormation').filter((s) => s.expertId === moi?.id)
  const [maintenant] = useState(() => new Date())
  if (!moi || !account) return <MessagePage type="404" />
  const suivies = onglet === 'suivies'
  // La formation choisie (ancienne adresse « Mes services › Sessions », ou `?formation=`).
  const formationId = id ?? params.get('formation') ?? ''
  const formation = services.find((s) => s.id === formationId)
  if (formationId && !formation && !suivies) return <MessagePage type="404" />

  // Une session rejointe, ou un reçu, s'ouvre dans la page.
  const rejoindre = params.get('rejoindre')
  if (suivies && rejoindre) return <SalleFormationClient compte={account} sessionId={rejoindre} />
  if (suivies && params.get('recu')) return <RecuFormation compte={account} paiementId={params.get('recu') ?? ''} />
  const aRejoindre = !suivies && rejoindre ? sessions.find((s) => s.id === rejoindre) : undefined
  const serviceARejoindre = services.find((s) => s.id === aRejoindre?.serviceId)
  if (aRejoindre && serviceARejoindre && peutRejoindreSession(aRejoindre, maintenant))
    return <SalleSession s={aRejoindre} service={serviceARejoindre} moi={account} estConsultant onQuitter={() => void navigate({ href: ROUTES.espaceConsultant.sessions(formation?.id) })} />

  const titre = formation && !suivies ? t('titre', { titre: formation.titre }) : t('rubrique.titre')
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={titre}
        sousTitre={suivies ? t('rubrique.sousTitreSuivies') : t('rubrique.sousTitre')}
        miettes={formation && !suivies ? [{ label: t('rubrique.titre'), to: ROUTES.espaceConsultant.sessions() }, { label: formation.titre }] : [{ label: t('rubrique.titre') }]}
        onglets={[
          { label: t('rubrique.onglets.mes'), to: ROUTES.espaceConsultant.sessions() },
          { label: t('rubrique.onglets.suivies'), to: ROUTES.espaceConsultant.formationsSuivies },
        ]}
        actions={suivies ? <BoutonTrouver /> : <ActionsSessions moi={moi} services={services} formation={formation} />}
      />
      {suivies ? (
        <CartePro titre={t('rubrique.onglets.suivies')} titreMasque serree>
          <ListeFormations compte={account} />
        </CartePro>
      ) : (
        <MesSessions moi={moi} services={services} sessions={formation ? sessions.filter((s) => s.serviceId === formation.id) : sessions} formation={formation} maintenant={maintenant} surFormation={(f) => setParams((p) => (f ? p.set('formation', f) : p.delete('formation'), p.delete('page'), p))} />
      )}
    </div>
  )
}

/** « Trouver une formation » : la liste des formations de la Consultation. */
function BoutonTrouver() {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions.rubrique' })
  return (
    <Button asChild variant="secondary">
      <Lien to={`${ROUTES.consultation}?vue=formations`}>
        <Search aria-hidden /> {t('trouver')}
      </Lien>
    </Button>
  )
}

/** « Voir la page de la formation » et « Publier une session » (pour une formation ; sinon, on la choisit dans un menu). */
function ActionsSessions({ moi, services, formation }: { moi: Expert; services: ServiceConsultant[]; formation?: ServiceConsultant }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions' })
  const [publier, setPublier] = useState<ServiceConsultant | null>(null)
  if (services.length === 0) return null
  return (
    <span className="flex flex-wrap gap-2">
      {formation && (
        <Button asChild variant="secondary">
          <Lien to={ROUTES.formationConsultant(formation.id)}>
            <Eye aria-hidden /> {t('voirPage')}
          </Lien>
        </Button>
      )}
      {formation ? (
        <Button onClick={() => setPublier(formation)}>
          <CalendarPlus aria-hidden /> {t('publier')}
        </Button>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button>
              <CalendarPlus aria-hidden /> {t('publier')} <ChevronDown aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-80">
            {services.map((s) => (
              <DropdownMenuItem key={s.id} onSelect={() => setPublier(s)}>
                {s.titre}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {publier && <FenetreSession service={publier} adresseParDefaut={moi.adresse} onFermer={() => setPublier(null)} />}
    </span>
  )
}

type Groupe = 'aujourdhui' | 'aVenir' | 'passees'
/** Les filtres de la liste de ses sessions (dans l'adresse, `?vue=`) : à venir (aujourd'hui compris), terminées, toutes. */
const VUES = ['aVenir', 'passees', 'toutes'] as const
type Vue = (typeof VUES)[number]
/** La valeur « Toutes les formations » du filtre (une liste déroulante n'accepte pas de valeur vide). */
const TOUTES = 'toutes'
const PAR_PAGE = 8

/**
 * Les sessions qu'il donne : les chiffres ; « Aujourd'hui » en tête (à
 * rejoindre) ; puis, à gauche, la liste en lignes courtes (À venir ·
 * Terminées · Toutes, la formation, 8 par page), chaque session avec ses
 * inscrits ; à droite, toujours visibles, les revenus des formations (total,
 * ce mois-ci, par formation).
 */
function MesSessions({ moi, services, sessions, formation, maintenant, surFormation }: { moi: Expert; services: ServiceConsultant[]; sessions: SessionFormation[]; formation?: ServiceConsultant; maintenant: Date; surFormation: (id: string) => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions' })
  const { t: tc } = useTranslation()
  const inscriptions = useCollection('inscriptionsFormation')
  const paiements = useCollection('paiementsConsultation')
  const inscritsTexte = useInscritsTexte()
  const [params, setParams] = useParametresRecherche()
  const navigate = useNavigate()
  const [ouverte, setOuverte] = useState<string | null>(null)
  // Fermer les inscriptions se confirme (plus personne ne pourra s'inscrire).
  const [aFermer, setAFermer] = useState<SessionFormation | null>(null)

  if (services.length === 0)
    return (
      <EmptyState
        icone={GraduationCap}
        titre={t('rubrique.aucuneFormation')}
        texte={t('rubrique.aucuneFormationTexte')}
        action={
          <Button asChild>
            <Lien to={ROUTES.espaceConsultant.nouveauService('formation')}>{t('rubrique.creer')}</Lien>
          </Button>
        }
      />
    )

  // Aujourd'hui : une session du jour ou en cours ; à venir ; terminées.
  const groupeDe = (s: SessionFormation): Groupe => {
    const etat = etatSession(s, maintenant)
    if (etat === 'passee') return 'passees'
    return etat === 'enCours' || isToday(parseISO(s.quand)) ? 'aujourdhui' : 'aVenir'
  }
  const aujourdhui = sessions.filter((s) => groupeDe(s) === 'aujourdhui').toSorted((a, b) => a.quand.localeCompare(b.quand))
  const prochaines = sessions.filter((s) => groupeDe(s) !== 'passees').toSorted((a, b) => a.quand.localeCompare(b.quand))
  const terminees = sessions.filter((s) => groupeDe(s) === 'passees').toSorted((a, b) => b.quand.localeCompare(a.quand))
  const listes: Record<Vue, SessionFormation[]> = { aVenir: prochaines, passees: terminees, toutes: [...prochaines, ...terminees] }
  const vue = VUES.find((v) => v === params.get('vue')) ?? 'aVenir'
  const liste = listes[vue]
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE))
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1))
  const visibles = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE)
  const prises = prochaines.reduce((n, s) => n + placesPrises(s, inscriptions), 0)
  const places = prochaines.reduce((n, s) => n + s.places, 0)

  // L'argent des formations : les places payées (net, après les 10 % de YIBOLO).
  const mesInscriptions = inscriptions.filter((i) => i.expertId === moi.id)
  const payes = paiements.filter((p) => p.statut === 'paye' && p.inscriptionId && mesInscriptions.some((i) => i.id === p.inscriptionId))
  const net = (l: typeof payes) => l.reduce((n, p) => n + p.montant - p.commission, 0)
  const deLaFormation = (id: string) => {
    const ids = new Set(mesInscriptions.filter((i) => i.serviceId === id).map((i) => i.id))
    return payes.filter((p) => p.inscriptionId && ids.has(p.inscriptionId))
  }
  const retenus = formation ? deLaFormation(formation.id) : payes
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.aujourdhui'), valeur: num(aujourdhui.length) },
    { nom: t('chiffres.aVenir'), valeur: num(prochaines.length) },
    { nom: t('chiffres.inscrits'), valeur: num(prises), detail: places ? t('chiffres.remplissage', { pct: num(Math.round((prises / places) * 100)) }) : undefined },
    { nom: formation ? t('chiffres.revenus') : t('chiffres.revenusTous'), valeur: fcfa(net(retenus)), detail: t('chiffres.ceMois', { montant: fcfa(net(retenus.filter((p) => isSameMonth(parseISO(p.le), maintenant)))) }) },
  ]
  const parFormation = services
    .map((s) => ({ s, vendues: mesInscriptions.filter((i) => i.serviceId === s.id).reduce((n, i) => n + (i.places || 1), 0), net: net(deLaFormation(s.id)) }))
    .toSorted((a, b) => b.net - a.net)

  const basculerInscriptions = async (s: SessionFormation, fermer: boolean) => {
    try {
      await fermerInscriptions(s, fermer)
      toast.success(t(fermer ? 'fermees' : 'rouvertes'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  const nomDe = (s: SessionFormation) => services.find((x) => x.id === s.serviceId)?.titre
  /** Une session : dans « Aujourd'hui », ses boutons en entier ; dans la liste, une ligne légère (« Inscrits », le reste dans « ⋯ »). */
  const ligne = (s: SessionFormation, ample = false) => (
    <div key={s.id} className="flex flex-col">
      <LigneSession
        compacte
        s={s}
        places={inscritsTexte(s)}
        enTete={
          formation ? undefined : (
            <Lien to={ROUTES.espaceConsultant.sessions(s.serviceId)} className="min-w-0 text-sm font-bold break-words text-foreground hover:text-primary">
              {nomDe(s)}
            </Lien>
          )
        }
        action={
          ample ? (
            <>
              {peutRejoindreSession(s, maintenant) && (
                <Button asChild size="sm">
                  <Lien to={ROUTES.espaceConsultant.sessions(formation?.id, s.id)}>{t('rejoindre')}</Lien>
                </Button>
              )}
              <Button size="sm" variant="secondary" aria-expanded={ouverte === s.id} onClick={() => setOuverte(ouverte === s.id ? null : s.id)}>
                {ouverte === s.id ? t('masquerInscrits') : t('voirInscritsPlaces', { count: placesPrises(s, inscriptions) })}
              </Button>
              {etatSession(s, maintenant) === 'aVenir' && (
                <Button size="sm" variant="outline" onClick={() => (s.statut === 'ouverte' ? setAFermer(s) : void basculerInscriptions(s, false))}>
                  {t(s.statut === 'ouverte' ? 'fermer' : 'rouvrir')}
                </Button>
              )}
            </>
          ) : (
          <span className="flex flex-wrap items-center gap-1 sm:flex-nowrap">
            {groupeDe(s) !== 'passees' && peutRejoindreSession(s, maintenant) && (
              <Button asChild size="sm">
                <Lien to={ROUTES.espaceConsultant.sessions(formation?.id, s.id)}>{t('rejoindre')}</Lien>
              </Button>
            )}
            <Button size="sm" variant="ghost" aria-expanded={ouverte === s.id} onClick={() => setOuverte(ouverte === s.id ? null : s.id)}>
              {ouverte === s.id ? t('masquerInscrits') : t('voirInscrits', { count: placesPrises(s, inscriptions) })}
            </Button>
            <MenuPlus
              label={t('rubrique.actionsSession')}
              actions={[
                { label: t('voirPage'), onSelect: () => void navigate({ href: ROUTES.formationConsultant(s.serviceId) }) },
                { label: t('fermer'), onSelect: () => setAFermer(s), masque: etatSession(s, maintenant) !== 'aVenir' || s.statut !== 'ouverte', danger: true },
                { label: t('rouvrir'), onSelect: () => void basculerInscriptions(s, false), masque: etatSession(s, maintenant) !== 'aVenir' || s.statut === 'ouverte' },
              ]}
            />
          </span>
          )
        }
      />
      {ouverte === s.id && <InscritsSession liste={inscritsDe(s, inscriptions)} />}
    </div>
  )

  return (
    <>
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      </CartePro>
      {aujourdhui.length > 0 && (
        <CartePro titre={t('groupes.aujourdhui', { count: aujourdhui.length })} description={t('rubrique.aujourdhuiTexte')} className="border-primary">
          <div className="flex flex-col">{aujourdhui.map((s) => ligne(s, true))}</div>
        </CartePro>
      )}
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <CartePro titre={t('rubrique.liste')}>
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <RangeePuces
              ariaLabel={t('rubrique.filtreVue')}
              valeur={vue}
              onChange={(v) => setParams((p) => (v === 'aVenir' ? p.delete('vue') : p.set('vue', v), p.delete('page'), p))}
              options={VUES.map((v) => ({ valeur: v, libelle: t(`rubrique.vues.${v}`, { count: listes[v].length }) }))}
            />
            {services.length > 1 && (
              <FiltreDeroulant
                label={t('rubrique.filtreFormation')}
                valeur={formation?.id ?? TOUTES}
                tous={{ valeur: TOUTES, libelle: t('rubrique.toutes') }}
                options={services.map((s) => ({ valeur: s.id, libelle: s.titre }))}
                surChoix={(f) => surFormation(f === TOUTES ? '' : f)}
              />
            )}
          </div>
          {visibles.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t(`rubrique.videVue.${vue}`)}</p>
          ) : (
            <div className="flex flex-col">{visibles.map((s) => ligne(s))}</div>
          )}
          {pages > 1 && <PaginationListe page={page} pages={pages} total={liste.length} parPage={PAR_PAGE} unite={t('rubrique.unite')} onPage={(n) => setParams((p) => (n === 1 ? p.delete('page') : p.set('page', String(n)), p))} />}
        </CartePro>
        <aside aria-label={t('rubrique.revenus')} className="flex flex-col gap-2 lg:sticky lg:top-24">
          <CartePro titre={t('rubrique.revenus')} description={t('chiffres.revenusDetail')}>
            <div className="flex flex-col gap-0.5">
              <b className="text-titre-sm font-extrabold text-foreground">{fcfa(net(payes))}</b>
              <span className="text-meta text-muted-foreground">{t('chiffres.ceMois', { montant: fcfa(net(payes.filter((p) => isSameMonth(parseISO(p.le), maintenant)))) })}</span>
            </div>
            <ul aria-label={t('rubrique.revenusParFormation')} className="flex flex-col">
              {parFormation.map(({ s, vendues, net: montant }) => (
                <li key={s.id} className="flex flex-col gap-0.5 border-t border-border py-2.5">
                  <Lien to={ROUTES.espaceConsultant.sessions(s.id)} className="text-sm font-bold break-words text-foreground hover:text-primary">
                    {s.titre}
                  </Lien>
                  <span className="flex items-center justify-between gap-2 text-meta text-muted-foreground">
                    {s.tarif === 0 ? t('gratuit') : t('rubrique.vendues', { count: vendues })}
                    <b className="text-sm text-foreground">{fcfa(montant)}</b>
                  </span>
                </li>
              ))}
            </ul>
            <Button asChild variant="secondary" size="md">
              <Lien to={ROUTES.espaceConsultant.revenus}>{t('rubrique.voirRevenus')}</Lien>
            </Button>
          </CartePro>
        </aside>
      </div>
      <ConfirmerRetrait
        ouverte={!!aFermer}
        titre={t('confirmerFermer.titre')}
        texte={t('confirmerFermer.texte', { titre: aFermer ? nomDe(aFermer) : '', places: aFermer ? placesPrises(aFermer, inscriptions) : 0 })}
        garder={t('confirmerFermer.garder')}
        retirer={t('fermer')}
        onFermer={() => setAFermer(null)}
        onConfirmer={() => {
          if (aFermer) void basculerInscriptions(aFermer, true)
          setAFermer(null)
        }}
      />
    </>
  )
}
