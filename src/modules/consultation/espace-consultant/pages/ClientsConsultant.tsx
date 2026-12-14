import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { parseISO, subDays } from 'date-fns'
import { Briefcase, CircleCheck, Handshake, Star, Users } from 'lucide-react'
import { BadgeClient, DossierClient } from '@/modules/consultation/espace-consultant/components/clients/DossierClient'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useClientsConsultant, type StatutClient } from '@/modules/consultation/espace-consultant/hooks/useClientsConsultant'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { RechercheListe } from '@/modules/ecole/etablissements/components/liste/RechercheListe'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { ListeDetail } from '@/shared/blocs/ListeDetail'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import type { TypeClient } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { pageDe } from '@/shared/utils/pages'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/** Clients par page (l'image : « 1 – 5 sur 28 clients »). */
const PAR_PAGE = 8
const TYPES: TypeClient[] = ['personne', 'entreprise', 'ecole', 'consultant']
const STATUTS: StatutClient[] = ['enCours', 'actif', 'inactif']
/** La période de la dernière activité : 30 jours, 90 jours, un an. */
const PERIODES = ['30', '90', '365'] as const

/**
 * « Mes clients » (image du client) : les chiffres (clients au total, actifs, prestations
 * en cours et réalisées, satisfaction), la recherche et les filtres (type, statut, période,
 * « Réinitialiser »), puis la liste à gauche et le dossier du client à droite.
 */
export function ClientsConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'clients' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const [maintenant] = useState(() => new Date())
  const clients = useClientsConsultant(moi, maintenant)
  const [params, setParams] = useParametresRecherche()
  if (!moi) return <MessagePage type="404" />
  const q = params.get('q') ?? ''
  const type = (TYPES.find((x) => x === params.get('type')) ?? 'tous') as TypeClient | 'tous'
  const statut = (STATUTS.find((x) => x === params.get('statut')) ?? 'tous') as StatutClient | 'tous'
  const periode = (PERIODES.find((x) => x === params.get('periode')) ?? 'tous') as (typeof PERIODES)[number] | 'tous'
  const filtres = !!q || type !== 'tous' || statut !== 'tous' || periode !== 'tous'
  const liste = clients.filter(
    (c) =>
      (!q || c.nom.toLowerCase().includes(q.toLowerCase())) &&
      (type === 'tous' || c.type === type) &&
      (statut === 'tous' || c.statut === statut) &&
      (periode === 'tous' || (!!c.derniere && parseISO(c.derniere) >= subDays(maintenant, Number(periode)))),
  )
  const paginee = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE)
  const ouvert = id ? clients.find((x) => x.compteId === id) : undefined
  if (id && !ouvert) return <MessagePage type="404" />
  // Sur ordinateur, le premier client de la page est ouvert à droite, comme sur l'image.
  const choisi = ouvert ?? paginee.elements[0]
  const recherche = params.toString()
  const suffixe = recherche ? `?${recherche}` : ''
  const changer = (cle: string, valeur: string) => setParams((p) => (valeur === 'tous' || !valeur ? p.delete(cle) : p.set(cle, valeur), p.delete('page'), p))
  const enCours = clients.reduce((n, c) => n + c.rendezVous.filter(occupe).length + c.missions.filter((m) => m.statut === 'enCours' || m.statut === 'aConfirmer').length, 0)
  const realisees = clients.reduce((n, c) => n + c.rendezVous.filter((r) => r.statut === 'termine').length + c.missions.filter((m) => m.statut === 'terminee').length, 0)
  const avis = clients.flatMap((c) => c.avis)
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
          <Grille colonnes="cinq" className={ouvert ? 'max-lg:hidden' : undefined}>
            <TuileChiffre icone={Users} ton="bleu" nom={t('chiffresListe.total')} valeur={num(clients.length)} />
            <TuileChiffre icone={Handshake} ton="vert" nom={t('chiffresListe.actifs')} valeur={num(clients.filter((c) => c.statut !== 'inactif').length)} />
            <TuileChiffre icone={Briefcase} ton="violet" nom={t('chiffresListe.enCours')} valeur={num(enCours)} />
            <TuileChiffre icone={CircleCheck} ton="orange" nom={t('chiffresListe.realisees')} valeur={num(realisees)} />
            <TuileChiffre icone={Star} ton="ambre" nom={t('chiffresListe.satisfaction')} valeur={avis.length ? `${num(Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10)}/5` : '—'} />
          </Grille>
          <CartePro titre={t('filtres.titre')} titreMasque className={ouvert ? 'max-lg:hidden' : undefined}>
            <div className="min-w-0 [&_form]:px-0">
              <RechercheListe key={q} valeur={q} placeholder={t('filtres.recherche')} bouton={t('filtres.chercher')} onRecherche={(v) => changer('q', v)} />
            </div>
            <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
              <FiltreDeroulant label={t('filtres.type')} tous={{ valeur: 'tous', libelle: t('filtres.tousTypes') }} valeur={type} surChoix={(v) => changer('type', v)} options={TYPES.map((x) => ({ valeur: x, libelle: tc(`consultation.typesClient.${x}`) }))} />
              <FiltreDeroulant label={t('filtres.statut')} tous={{ valeur: 'tous', libelle: t('filtres.tousStatuts') }} valeur={statut} surChoix={(v) => changer('statut', v)} options={STATUTS.map((x) => ({ valeur: x, libelle: t(`statuts.${x}`) }))} />
              <FiltreDeroulant label={t('filtres.periode')} tous={{ valeur: 'tous', libelle: t('filtres.toutePeriode') }} valeur={periode} surChoix={(v) => changer('periode', v)} options={PERIODES.map((x) => ({ valeur: x, libelle: t(`filtres.periodes.${x}`) }))} />
              <Button variant="ghost" disabled={!filtres} onClick={() => setParams((p) => (['q', 'type', 'statut', 'periode', 'page'].forEach((k) => p.delete(k)), p))}>
                {t('filtres.reinitialiser')}
              </Button>
            </div>
          </CartePro>
          {liste.length === 0 && !ouvert ? (
            <CartePro>
              <EmptyState icone={Users} titre={t('aucunResultat')} texte={t('aucunResultatTexte')} className="border-0 bg-transparent" />
            </CartePro>
          ) : (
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
                          <LogoEcole src={c.photo} nom={c.nom} genre={c.type === 'ecole' ? 'ecole' : c.type === 'entreprise' ? 'entreprise' : 'personne'} civilite={c.civilite} className="size-11 flex-none rounded-full text-sm" />
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <b className="text-sm break-words text-foreground">{c.nom}</b>
                            <span className="text-meta text-muted-foreground">{[tc(`consultation.typesClient.${c.type}`), c.ville].filter(Boolean).join(' · ')}</span>
                          </span>
                          <BadgeClient statut={c.statut} />
                        </Lien>
                      </li>
                    ))}
                  </ul>
                  <PaginationListe page={paginee.page} pages={paginee.pages} total={liste.length} parPage={PAR_PAGE} unite={t('unite', { count: liste.length })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
                </>
              }
              detail={choisi ? <DossierClient key={choisi.compteId} c={choisi} moi={moi} maintenant={maintenant} /> : null}
            />
          )}
        </>
      )}
    </div>
  )
}
