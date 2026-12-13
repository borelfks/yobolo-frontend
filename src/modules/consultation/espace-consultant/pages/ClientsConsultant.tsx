import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { ListeDetail } from '@/shared/blocs/ListeDetail'
import { Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Expert, Mission, PaiementConsultation, RendezVous, TypeClient } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa, num } from '@/shared/utils/format'
import { etapeAPayer } from '@/shared/utils/missions'
import { occupe } from '@/shared/utils/reservations'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'

/** Clients par page. */
const PAR_PAGE = 8

/** Un client du consultant, rassemblé à partir de ses rendez-vous, missions, demandes et paiements. */
type Client = { compteId: string; nom: string; type: TypeClient; rendezVous: RendezVous[]; missions: Mission[]; paiements: PaiementConsultation[]; paye: number; aPayer: number; enCours: boolean }

/** Les clients du consultant : tous ceux qui l'ont consulté (rendez-vous, missions, demandes). */
function useClients(moi?: Expert): Client[] {
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi?.id)
  const missions = useCollection('missions').filter((m) => m.expertId === moi?.id)
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === moi?.id)
  const paiements = useCollection('paiementsConsultation').filter((p) => p.expertId === moi?.id)
  const par = new Map<string, Client>()
  const ajouter = (compteId: string, nom: string, type: TypeClient) => {
    if (!par.has(compteId)) par.set(compteId, { compteId, nom, type, rendezVous: [], missions: [], paiements: [], paye: 0, aPayer: 0, enCours: false })
    return par.get(compteId)!
  }
  for (const d of demandes) ajouter(d.clientCompteId, d.clientNom, d.clientType)
  for (const r of rendezVous) ajouter(r.clientCompteId, r.clientNom, r.clientType).rendezVous.push(r)
  for (const m of missions) ajouter(m.clientCompteId, m.clientNom, m.clientType).missions.push(m)
  for (const p of paiements) par.get(p.clientCompteId)?.paiements.push(p)
  for (const c of par.values()) {
    c.paye = c.paiements.filter((p) => p.statut === 'paye').reduce((n, p) => n + p.montant, 0)
    c.aPayer = c.rendezVous.filter((r) => r.statut === 'aPayer').reduce((n, r) => n + r.montant, 0) + c.missions.reduce((n, m) => n + (etapeAPayer(m)?.montant ?? 0), 0)
    c.enCours = c.rendezVous.some(occupe) || c.missions.some((m) => m.statut === 'enCours' || m.statut === 'aConfirmer' || m.statut === 'proposee')
  }
  return [...par.values()].sort((a, b) => Number(b.enCours) - Number(a.enCours) || b.paye - a.paye || a.nom.localeCompare(b.nom))
}

/**
 * « Mes clients » (canevas, page 9) : tous ceux qui l'ont consulté
 * (personnes, entreprises, écoles, consultants), leurs rendez-vous, missions
 * et ce qu'ils ont payé ; le dossier d'un client : rendez-vous, missions, paiements.
 */
export function ClientsConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'clients' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const clients = useClients(moi)
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi?.id)
  const [params, setParams] = useParametresRecherche()
  if (!moi) return <MessagePage type="404" />
  const paginee = pageDe(clients, Number(params.get('page') ?? 1), PAR_PAGE)
  const suffixe = paginee.page > 1 ? `?page=${paginee.page}` : ''
  const ouvert = id ? clients.find((x) => x.compteId === id) : undefined
  if (id && !ouvert) return <MessagePage type="404" />
  // Sur ordinateur, le premier client de la page est ouvert à droite, comme sur l'image.
  const choisi = ouvert ?? paginee.elements[0]
  const enCours = clients.reduce((n, c) => n + c.rendezVous.filter(occupe).length + c.missions.filter((m) => m.statut === 'enCours' || m.statut === 'aConfirmer').length, 0)
  const realisees = clients.reduce((n, c) => n + c.rendezVous.filter((r) => r.statut === 'termine').length + c.missions.filter((m) => m.statut === 'terminee').length, 0)
  const chiffres: Chiffre[] = [
    { nom: t('chiffresListe.total'), valeur: num(clients.length) },
    { nom: t('chiffresListe.actifs'), valeur: num(clients.filter((c) => c.enCours).length) },
    { nom: t('chiffresListe.enCours'), valeur: num(enCours) },
    { nom: t('chiffresListe.realisees'), valeur: num(realisees) },
    { nom: t('chiffresListe.satisfaction'), valeur: avis.length ? `${num(Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10)}/5` : '—' },
  ]
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      {clients.length === 0 ? (
        <CartePro>
          <EmptyState icone={Users} titre={t('vide')} texte={t('videTexte')} className="border-0 bg-transparent" />
        </CartePro>
      ) : (
        <>
          <CartePro titre={t('chiffresListe.titre')} titreMasque className={ouvert ? 'max-lg:hidden' : undefined}>
            <BandeauChiffres colonnes={5} colonnesMobile={2} chiffres={chiffres} bordure="bas" />
          </CartePro>
          <ListeDetail
            ouvert={!!ouvert}
            retour={{ label: t('titre'), to: `${ROUTES.espaceConsultant.clients}${suffixe}` }}
            liste={
              <>
                <ul className="flex flex-col gap-2">
                  {paginee.elements.map((c) => (
                    <li key={c.compteId}>
                      <Lien
                        to={`${ROUTES.espaceConsultant.client(c.compteId)}${suffixe}`}
                        aria-current={c.compteId === choisi?.compteId ? 'true' : undefined}
                        className={cn('flex items-center gap-3 rounded-lg border bg-card p-3 no-underline transition-colors hover:border-primary', c.compteId === choisi?.compteId ? 'border-primary ring-1 ring-primary' : 'border-border')}
                      >
                        <LogoEcole nom={c.nom} className="size-11 flex-none rounded-full text-sm" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <b className="text-sm break-words text-foreground">{c.nom}</b>
                          <span className="text-meta text-muted-foreground">
                            {tc(`consultation.typesClient.${c.type}`)} · {t('nbRdv', { count: c.rendezVous.length })} · {t('nbMissions', { count: c.missions.length })}
                          </span>
                        </span>
                        <Badge variant={c.enCours ? 'blue' : 'gray'}>{c.enCours ? t('enCours') : t('actif')}</Badge>
                      </Lien>
                    </li>
                  ))}
                </ul>
                <PaginationListe page={paginee.page} pages={paginee.pages} total={clients.length} parPage={PAR_PAGE} unite={t('unite', { count: clients.length })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
              </>
            }
            detail={choisi ? <Dossier key={choisi.compteId} c={choisi} /> : null}
          />
        </>
      )}
    </div>
  )
}

/** Le dossier d'un client, à droite : ses chiffres, ses rendez-vous, ses missions, ses paiements. */
function Dossier({ c }: { c: Client }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'clients' })
  const { t: tc } = useTranslation()
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.rdv'), valeur: num(c.rendezVous.length) },
    { nom: t('chiffres.missions'), valeur: num(c.missions.length) },
    { nom: t('chiffres.paye'), valeur: fcfa(c.paye) },
    { nom: t('chiffres.aPayer'), valeur: fcfa(c.aPayer) },
  ]
  return (
    <CartePro titre={c.nom} description={t('dossier', { type: tc(`consultation.typesClient.${c.type}`) })} action={<Badge variant={c.enCours ? 'blue' : 'gray'}>{c.enCours ? t('enCours') : t('actif')}</Badge>}>
      <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      <Section titre={t('rendezVous')}>
        {c.rendezVous.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('aucunRdv')}</p>
        ) : (
          <ul>
            {[...c.rendezVous]
              .sort((a, b) => b.quand.localeCompare(a.quand))
              .map((r) => (
                <LigneRdv key={r.id} r={r} avecJour />
              ))}
          </ul>
        )}
      </Section>
      {c.missions.length > 0 && (
        <Section titre={t('missions')}>
          <div>
            {c.missions.map((m) => (
              <Rangee
                key={m.id}
                titre={m.titre}
                detail={formaterDate(m.le, 'abregee')}
                fin={
                  <span className="flex flex-wrap items-center gap-2">
                    <BadgeMission statut={m.statut} />
                    <Button asChild variant="outline" size="sm">
                      <Lien to={ROUTES.espaceConsultant.mission(m.id)}>{t('ouvrir')}</Lien>
                    </Button>
                  </span>
                }
              />
            ))}
          </div>
        </Section>
      )}
      <Section titre={t('paiements')}>
        {c.paiements.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('aucunPaiement')}</p>
        ) : (
          <div>
            {[...c.paiements]
              .sort((a, b) => b.le.localeCompare(a.le))
              .map((p) => (
                <Rangee
                  key={p.id}
                  titre={p.libelle}
                  detail={[formaterDate(p.le, 'abregee'), tc(`consultation.moyens.${p.moyen}`), p.reference].join(' · ')}
                  fin={
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="flex flex-col items-end text-right">
                        <b className="text-sm text-foreground">{fcfa(p.montant)}</b>
                        <span className="text-xs text-muted-foreground">{p.statut === 'rembourse' ? tc('consultation.statutsPaiement.rembourse') : t('dontYibolo', { montant: fcfa(p.commission) })}</span>
                      </span>
                      <Button asChild variant="outline" size="sm">
                        <Lien to={ROUTES.espaceConsultant.facture(p.id)}>{t('facture')}</Lien>
                      </Button>
                    </span>
                  }
                />
              ))}
          </div>
        )}
      </Section>
    </CartePro>
  )
}

/** Un intertitre du dossier d'un client. */
function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-extrabold text-foreground">{titre}</h3>
      {children}
    </section>
  )
}
