import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { parseISO } from 'date-fns'
import { ArrowRight, Briefcase, CalendarCheck, CalendarPlus, CircleCheck, Inbox, Mail, MapPin, MessageSquare, Phone, Presentation, Star, UserRound, Video, Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { FenetrePlanifier } from '@/modules/consultation/espace-consultant/components/FenetresMission'
import type { ClientConsultant, StatutClient } from '@/modules/consultation/espace-consultant/hooks/useClientsConsultant'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/shadcn/tabs'
import type { Expert, PieceConsultant } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa, num } from '@/shared/utils/format'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const ONGLETS = ['apercu', 'prestations', 'documents', 'echanges', 'historique'] as const
const TONS_STATUT: Record<StatutClient, 'blue' | 'green' | 'gray'> = { enCours: 'blue', actif: 'green', inactif: 'gray' }

/** Le statut d'un client, en badge : « Prestation en cours », « Client actif », « Inactif ». */
export function BadgeClient({ statut }: { statut: StatutClient }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'clients.statuts' })
  return <Badge variant={TONS_STATUT[statut]}>{t(statut)}</Badge>
}

/**
 * Le dossier d'un client, à droite de la liste (image du client) : son en-tête, puis
 * Aperçu (contact, collaboration, prochaine étape, prestations récentes, documents),
 * Prestations, Documents, Échanges, Historique ; en bas, les actions possibles.
 */
export function DossierClient({ c, moi, maintenant }: { c: ClientConsultant; moi: Expert; maintenant: Date }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'clients' })
  const { t: tc } = useTranslation()
  const messages = useCollection('messagesConsultation')
  const services = useCollection('servicesConsultant')
  const sessions = useCollection('sessionsFormation')
  const titreFormation = (serviceId: string) => services.find((s) => s.id === serviceId)?.titre ?? ''
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]>('apercu')
  const [planifier, setPlanifier] = useState(false)
  const rdvIds = new Set(c.rendezVous.map((r) => r.id))
  const missionIds = new Set(c.missions.map((m) => m.id))
  const echanges = messages.filter((m) => (m.rendezVousId && rdvIds.has(m.rendezVousId)) || (m.missionId && missionIds.has(m.missionId))).sort((a, b) => b.le.localeCompare(a.le))
  // Les documents partagés : ceux des demandes, des missions, des livrables et des échanges.
  const documents: { piece: PieceConsultant; source: string; le: string }[] = [
    ...c.demandes.flatMap((d) => d.pieces.map((piece) => ({ piece, source: d.objet, le: d.le }))),
    ...c.missions.flatMap((m) => [...m.pieces.map((piece) => ({ piece, source: m.titre, le: m.le })), ...m.livres.map((l) => ({ piece: l.fichier, source: m.titre, le: l.le }))]),
    ...echanges.flatMap((m) => (m.piece ? [{ piece: m.piece, source: m.auteurNom, le: m.le }] : [])),
  ].sort((a, b) => b.le.localeCompare(a.le))
  const realisees = [...c.rendezVous.filter((r) => r.statut === 'termine').map((r) => ({ id: r.id, titre: r.titre, le: r.quand, vers: ROUTES.espaceConsultant.rendezVous(r.id) })), ...c.missions.filter((m) => m.statut === 'terminee').map((m) => ({ id: m.id, titre: m.titre, le: m.le, vers: ROUTES.espaceConsultant.mission(m.id) }))].sort((a, b) => b.le.localeCompare(a.le))
  const enCours = c.rendezVous.filter((r) => occupe(r)).length + c.missions.filter((m) => m.statut === 'enCours' || m.statut === 'aConfirmer').length
  const prochain = c.rendezVous.filter((r) => occupe(r) && parseISO(r.quand) >= maintenant).sort((a, b) => a.quand.localeCompare(b.quand))[0]
  const missionEnCours = c.missions.find((m) => m.statut === 'enCours')
  // « Envoyer un message » : la mission en cours, sinon le prochain rendez-vous (leur conversation).
  const conversation = missionEnCours ? ROUTES.espaceConsultant.mission(missionEnCours.id) : prochain ? ROUTES.espaceConsultant.rendezVous(prochain.id) : undefined
  const note = c.avis.length ? Math.round((c.avis.reduce((n, a) => n + a.note, 0) / c.avis.length) * 10) / 10 : undefined
  const historique = [
    ...c.demandes.map((d) => ({ id: d.id, icone: Inbox, ton: 'bleu' as const, titre: t('histo.demande', { objet: d.objet }), le: d.le, vers: ROUTES.espaceConsultant.demande(d.id) })),
    ...c.rendezVous.map((r) => ({ id: r.id, icone: CalendarCheck, ton: 'violet' as const, titre: t('histo.rdv', { titre: r.titre, statut: tc(`consultation.statutsRdv.${r.statut}`) }), le: r.quand, vers: ROUTES.espaceConsultant.rendezVous(r.id) })),
    ...c.missions.map((m) => ({ id: m.id, icone: Briefcase, ton: 'orange' as const, titre: t('histo.mission', { titre: m.titre, statut: tc(`consultation.statutsMission.${m.statut}`) }), le: m.le, vers: ROUTES.espaceConsultant.mission(m.id) })),
    ...c.inscriptions.map((i) => ({ id: i.id, icone: Presentation, ton: 'violet' as const, titre: t('histo.formation', { titre: titreFormation(i.serviceId), count: i.places || 1 }), le: i.le, vers: ROUTES.espaceConsultant.sessions(i.serviceId) })),
    ...c.paiements.map((p) => ({ id: p.id, icone: Wallet, ton: 'vert' as const, titre: t('histo.paiement', { montant: fcfa(p.montant), libelle: p.libelle }), le: p.le, vers: ROUTES.espaceConsultant.facture(p.id) })),
  ].sort((a, b) => b.le.localeCompare(a.le))
  return (
    <CartePro titre={c.nom} titreMasque>
      <div className="flex items-start gap-3">
        <LogoEcole src={c.photo} nom={c.nom} genre={c.type === 'ecole' ? 'ecole' : c.type === 'entreprise' ? 'entreprise' : 'personne'} civilite={c.civilite} className="size-14 flex-none rounded-lg text-base" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold break-words text-foreground">{c.nom}</h2>
            <BadgeClient statut={c.statut} />
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground">
            <span className="flex items-center gap-1">
              <UserRound className="size-3.5" aria-hidden /> {tc(`consultation.typesClient.${c.type}`)}
            </span>
            {c.ville && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden /> {c.ville}
              </span>
            )}
          </span>
        </div>
      </div>
      <Tabs value={onglet} onValueChange={(v) => setOnglet(v as (typeof ONGLETS)[number])}>
        <TabsList className="h-auto w-full flex-wrap justify-start gap-y-1">
          {ONGLETS.map((o) => (
            <TabsTrigger key={o} value={o}>
              {t(`onglets.${o}`)}
              {o === 'documents' && documents.length > 0 && ` (${num(documents.length)})`}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="apercu" className="flex flex-col gap-4 pt-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Bloc titre={t('apercu.infos')}>
              <ul className="flex flex-col gap-1.5 text-sm text-foreground">
                {c.contact.nom && (
                  <li className="flex items-center gap-2">
                    <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {t('apercu.contact', { nom: c.contact.nom })}
                  </li>
                )}
                {c.contact.telephone && (
                  <li className="flex items-center gap-2">
                    <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {c.contact.telephone}
                  </li>
                )}
                {c.contact.email && (
                  <li className="flex min-w-0 items-center gap-2">
                    <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden /> <span className="truncate">{c.contact.email}</span>
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <CalendarCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {t('apercu.derniere', { date: c.derniere ? formaterDate(c.derniere, 'abregee') : '—' })}
                </li>
              </ul>
            </Bloc>
            <Bloc titre={t('apercu.collaboration')}>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { icone: Briefcase, valeur: num(c.rendezVous.length + c.missions.length + c.inscriptions.length), nom: t('apercu.prestations') },
                  { icone: CircleCheck, valeur: num(realisees.length), nom: t('apercu.realisees') },
                  { icone: CalendarCheck, valeur: num(enCours), nom: t('apercu.enCours') },
                  { icone: Star, valeur: note === undefined ? '—' : `${num(note)}/5`, nom: t('apercu.note') },
                ].map((x) => (
                  <span key={x.nom} className="flex items-center gap-2 rounded-md bg-muted px-2.5 py-2">
                    <x.icone className="size-4 shrink-0 text-primary" aria-hidden />
                    <span className="flex min-w-0 flex-col">
                      <b className="text-sm text-foreground">{x.valeur}</b>
                      <span className="text-xs text-muted-foreground">{x.nom}</span>
                    </span>
                  </span>
                ))}
              </div>
            </Bloc>
          </div>
          <Bloc titre={t('apercu.prochaine')}>
            {prochain ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-success-wash px-3 py-2.5">
                <span className="flex min-w-0 flex-col">
                  <b className="text-sm break-words text-foreground">{prochain.titre}</b>
                  <span className="text-meta text-muted-foreground">{formaterDate(prochain.quand, 'dateHeure')}</span>
                </span>
                {prochain.mode === 'enLigne' && prochain.statut === 'confirme' ? (
                  <Button asChild size="sm" variant="secondary">
                    <Lien to={ROUTES.salle(prochain.id)}>
                      <Video aria-hidden /> {t('apercu.rejoindre')}
                    </Lien>
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="secondary">
                    <Lien to={ROUTES.espaceConsultant.rendezVous(prochain.id)}>{t('apercu.voir')}</Lien>
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('apercu.aucuneEtape')}</p>
            )}
          </Bloc>
          <div className="grid gap-3 sm:grid-cols-2">
            <Bloc titre={t('apercu.recentes')} action={realisees.length > 3 ? <VoirTout onClick={() => setOnglet('prestations')} /> : undefined}>
              {realisees.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('apercu.aucuneRealisee')}</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {realisees.slice(0, 3).map((x) => (
                    <li key={x.id}>
                      <Lien to={x.vers} className="flex items-start gap-2 text-sm text-foreground no-underline hover:text-primary">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        <span className="min-w-0 flex-1 break-words">{x.titre}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{formaterDate(x.le, 'jourMois')}</span>
                      </Lien>
                    </li>
                  ))}
                </ul>
              )}
            </Bloc>
            <Bloc titre={t('apercu.documents', { count: documents.length })} action={documents.length > 3 ? <VoirTout onClick={() => setOnglet('documents')} /> : undefined}>
              {documents.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('aucunDocument')}</p>
              ) : (
                <div>
                  {documents.slice(0, 3).map((d, i) => (
                    <RangeePiece key={`${d.piece.fichierId ?? d.piece.nom}-${i}`} titre={d.piece.nom} fichierId={d.piece.fichierId} />
                  ))}
                </div>
              )}
            </Bloc>
          </div>
        </TabsContent>
        <TabsContent value="prestations" className="flex flex-col gap-4 pt-3">
          <Bloc titre={t('rendezVous')}>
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
          </Bloc>
          {c.inscriptions.length > 0 && (
            <Bloc titre={t('formations')}>
              <div>
                {[...c.inscriptions]
                  .sort((a, b) => b.le.localeCompare(a.le))
                  .map((i) => {
                    const s = sessions.find((x) => x.id === i.sessionId)
                    return (
                      <Rangee
                        key={i.id}
                        titre={titreFormation(i.serviceId)}
                        detail={[s ? formaterDate(s.quand, 'dateHeure') : '', t('places', { count: i.places || 1 }), fcfa(i.montant), i.statut === 'annulee' ? t('inscriptionAnnulee') : ''].filter(Boolean).join(' · ')}
                        fin={
                          <Button asChild variant="outline" size="sm">
                            <Lien to={ROUTES.espaceConsultant.sessions(i.serviceId)}>{t('ouvrir')}</Lien>
                          </Button>
                        }
                      />
                    )
                  })}
              </div>
            </Bloc>
          )}
          {c.missions.length > 0 && (
            <Bloc titre={t('missions')}>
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
            </Bloc>
          )}
          <Bloc titre={t('paiements')}>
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
                      detail={[formaterDate(p.le, 'abregee'), tc(`consultation.moyens.${p.moyen}`)].join(' · ')}
                      fin={
                        <span className="flex flex-wrap items-center gap-2">
                          <b className="text-sm text-foreground">{fcfa(p.montant)}</b>
                          <Button asChild variant="outline" size="sm">
                            <Lien to={ROUTES.espaceConsultant.facture(p.id)}>{t('facture')}</Lien>
                          </Button>
                        </span>
                      }
                    />
                  ))}
              </div>
            )}
          </Bloc>
        </TabsContent>
        <TabsContent value="documents" className="pt-3">
          {documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('aucunDocument')}</p>
          ) : (
            <div>
              {documents.map((d, i) => (
                <RangeePiece key={`${d.piece.fichierId ?? d.piece.nom}-${i}`} titre={d.piece.nom} fichierId={d.piece.fichierId} detail={`${d.source} · ${formaterDate(d.le, 'abregee')}`} />
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="echanges" className="pt-3">
          {echanges.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('aucunEchange')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {echanges.slice(0, 20).map((m) => (
                <li key={m.id}>
                  <Lien to={m.missionId ? ROUTES.espaceConsultant.mission(m.missionId) : ROUTES.espaceConsultant.rendezVous(m.rendezVousId!)} className="flex flex-col gap-0.5 rounded-md border border-border px-3 py-2.5 no-underline hover:bg-row-hover">
                    <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <b className="text-foreground">{m.auteurNom}</b>
                      {formaterDate(m.le, 'dateHeure')}
                    </span>
                    <span className="text-sm break-words text-foreground">{m.texte || m.piece?.nom}</span>
                  </Lien>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="historique" className="pt-3">
          <div>
            {historique.map((h) => (
              <Lien key={`${h.id}-${h.le}`} to={h.vers} className="block no-underline hover:bg-row-hover">
                <Rangee compacte debut={<Pastille icone={h.icone} ton={h.ton} carree />} titre={h.titre} detail={formaterDate(h.le, 'dateHeure')} />
              </Lien>
            ))}
          </div>
        </TabsContent>
      </Tabs>
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {missionEnCours && (
          <Button onClick={() => setPlanifier(true)}>
            <CalendarPlus aria-hidden /> {t('actions.planifier')}
          </Button>
        )}
        {conversation && (
          <Button asChild variant="secondary">
            <Lien to={conversation}>
              <MessageSquare aria-hidden /> {t('actions.message')}
            </Lien>
          </Button>
        )}
        <Button variant="outline" onClick={() => setOnglet('historique')}>
          {t('actions.historique')}
        </Button>
      </div>
      {planifier && missionEnCours && <FenetrePlanifier m={missionEnCours} moi={moi} onFermer={() => setPlanifier(false)} />}
    </CartePro>
  )
}

/** Un bloc du dossier : son titre, et un lien à droite. */
function Bloc({ titre, action, children }: { titre: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-border p-3">
      <span className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-foreground">{titre}</h3>
        {action}
      </span>
      {children}
    </section>
  )
}

/** « Voir tout » : ouvre l'onglet où tout est listé. */
function VoirTout({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'clients' })
  return (
    <Button variant="link" size="sm" className="h-auto px-0" onClick={onClick}>
      {t('voirTout')} <ArrowRight aria-hidden />
    </Button>
  )
}
