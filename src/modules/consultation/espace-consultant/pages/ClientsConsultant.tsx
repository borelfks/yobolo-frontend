import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { useCollection } from '@/data'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Expert, Mission, PaiementConsultation, RendezVous, TypeClient } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa, num } from '@/shared/utils/format'
import { etapeAPayer } from '@/shared/utils/missions'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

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
  if (!moi) return <MessagePage type="404" />
  if (id) {
    const c = clients.find((x) => x.compteId === id)
    return c ? <Dossier c={c} /> : <MessagePage type="404" />
  }
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <CartePro>
        {clients.length === 0 ? (
          <EmptyState icone={Users} titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
        ) : (
          <ul>
            {clients.map((c) => (
              <li key={c.compteId} className="border-t border-border first:border-t-0">
                <Lien to={ROUTES.espaceConsultant.client(c.compteId)} className="flex flex-wrap items-center gap-3 py-3.5 hover:bg-row-hover sm:flex-nowrap">
                  <LogoEcole nom={c.nom} className="size-11 flex-none rounded-full text-sm" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <b className="text-base break-words text-foreground">{c.nom}</b>
                    <span className="text-meta text-muted-foreground">
                      {tc(`consultation.typesClient.${c.type}`)} · {t('nbRdv', { count: c.rendezVous.length })} · {t('nbMissions', { count: c.missions.length })} · {fcfa(c.paye)}
                    </span>
                  </span>
                  <Badge variant={c.enCours ? 'blue' : 'gray'}>{c.enCours ? t('enCours') : t('actif')}</Badge>
                </Lien>
              </li>
            ))}
          </ul>
        )}
      </CartePro>
    </div>
  )
}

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
    <div className="flex flex-col gap-2">
      <EnteteEspace titre={c.nom} sousTitre={t('dossier', { type: tc(`consultation.typesClient.${c.type}`) })} miettes={[{ label: t('titre'), to: ROUTES.espaceConsultant.clients }, { label: c.nom }]} />
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      </CartePro>
      <CartePro titre={t('rendezVous')}>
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
      </CartePro>
      {c.missions.length > 0 && (
        <CartePro titre={t('missions')}>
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
        </CartePro>
      )}
      <CartePro titre={t('paiements')}>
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
      </CartePro>
    </div>
  )
}
