import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { addMonths, isSameMonth, parseISO, startOfMonth, subMonths } from 'date-fns'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { ArrowRight, BarChart3, CalendarRange, CircleCheck, Clock, History, Hourglass, Landmark, RotateCcw, ShieldCheck, Smartphone, TrendingUp, Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { DocumentPaiement } from '@/modules/consultation/consultants/components/mes/DocumentPaiement'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { PARTS_REVENUS, repartitionDesRevenus } from '@/modules/consultation/espace-consultant/espaceRevenus'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BadgePaiement } from '@/shared/blocs/BadgesConsultation'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ChampTelephone, ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/shared/shadcn/chart'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import type { Expert, MoyenPaiement } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa, num, pct } from '@/shared/utils/format'
import { etapeAPayer, gainsDe, retirerGains } from '@/shared/utils/missions'
import { numeroValide } from '@/shared/utils/telephone'
import { ROUTES } from '@/shared/utils/routes'

/** Les couleurs de la répartition (jetons des graphiques) : dans l'anneau, et en pastille dans la légende. */
const COULEURS = { consultation: 'var(--color-chart-1)', formation: 'var(--color-chart-2)', pack: 'var(--color-chart-3)', mission: 'var(--color-chart-4)' } as const
const PASTILLES = { consultation: 'bg-chart-1', formation: 'bg-chart-2', pack: 'bg-chart-3', mission: 'bg-chart-4' } as const

/**
 * « Revenus & Paiements » (image du client) : les chiffres (revenus totaux, encaissés, en
 * attente, ce mois-ci), l'évolution sur 6 mois, le solde disponible et « Retirer mes fonds »
 * (vers son Mobile Money, simulé), les transactions récentes, la répartition des revenus et
 * les actions rapides. `?vue=historique` : tous les paiements (avec leur facture) et les retraits.
 */
export function RevenusConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const [params] = useParametresRecherche()
  const paiements = useCollection('paiementsConsultation')
    .filter((p) => p.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const retraits = useCollection('retraits')
    .filter((r) => r.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const tousRdv = useCollection('rendezVous').filter((r) => r.expertId === moi?.id)
  const missions = useCollection('missions').filter((m) => m.expertId === moi?.id)
  const services = useCollection('servicesConsultant').filter((s) => s.expertId === moi?.id)
  const [maintenant] = useState(() => new Date())
  const [retrait, setRetrait] = useState(false)
  if (!moi) return <MessagePage type="404" />
  if (id) {
    const p = paiements.find((x) => x.id === id)
    return p ? <DocumentPaiement p={p} retour={ROUTES.espaceConsultant.revenus} facture={{ emetteur: moi.nom, detail: [moi.titre, moi.ville].filter(Boolean).join(' · ') }} /> : <MessagePage type="404" />
  }
  if (params.get('vue') === 'historique') return <Historique moi={moi} />

  const g = gainsDe(paiements, retraits)
  const aPayer = tousRdv.filter((r) => r.statut === 'aPayer')
  const attente = aPayer.reduce((n, r) => n + r.montant, 0) + missions.reduce((n, m) => n + (etapeAPayer(m)?.montant ?? 0), 0)
  const payes = paiements.filter((p) => p.statut === 'paye')
  const duMois = (mois: Date) => payes.filter((p) => isSameMonth(parseISO(p.le), mois)).reduce((n, p) => n + p.montant, 0)
  const ceMois = duMois(maintenant)
  const moisDernier = duMois(subMonths(maintenant, 1))
  // L'évolution sur les 6 derniers mois, et la comparaison avec les 6 mois d'avant.
  const debut = startOfMonth(subMonths(maintenant, 5))
  const points = Array.from({ length: 6 }, (_, i) => addMonths(debut, i)).map((m) => ({ mois: formaterDate(m, 'moisCourt'), revenus: duMois(m) }))
  const total6 = points.reduce((n, p) => n + p.revenus, 0)
  const avant6 = Array.from({ length: 6 }, (_, i) => duMois(subMonths(debut, i + 1))).reduce((n, x) => n + x, 0)
  const variation = (actuel: number, avant: number) => (avant > 0 ? (actuel - avant) / avant : undefined)
  const v6 = variation(total6, avant6)
  const vMois = variation(ceMois, moisDernier)
  const signe = (v: number) => `${v >= 0 ? '+' : '−'}${pct(Math.abs(v))}`
  // Les transactions récentes : les paiements reçus et ce que les clients doivent encore.
  const transactions = [
    ...paiements.map((p) => ({ id: p.id, titre: p.libelle, client: p.clientNom, montant: p.montant, le: p.le, etat: p.statut === 'paye' ? ('paye' as const) : ('rembourse' as const), vers: ROUTES.espaceConsultant.facture(p.id) })),
    ...aPayer.map((r) => ({ id: r.id, titre: r.titre, client: r.clientNom, montant: r.montant, le: r.le, etat: 'attente' as const, vers: ROUTES.espaceConsultant.rendezVous(r.id) })),
  ]
    .sort((a, b) => b.le.localeCompare(a.le))
    .slice(0, 5)
  const parts = repartitionDesRevenus(paiements, tousRdv, services)
  const totalParts = PARTS_REVENUS.reduce((n, p) => n + parts[p], 0)
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <Grille colonnes="quatre">
        <TuileChiffre icone={Wallet} ton="bleu" nom={t('chiffres.totaux')} valeur={fcfa(g.brut + attente)} />
        <TuileChiffre icone={CircleCheck} ton="vert" nom={t('chiffres.encaisses')} valeur={fcfa(g.brut)} detail={t('chiffres.dontFrais', { montant: fcfa(g.frais) })} />
        <TuileChiffre icone={Clock} ton="violet" nom={t('chiffres.attente')} valeur={fcfa(attente)} />
        <TuileChiffre icone={CalendarRange} ton="orange" nom={t('chiffres.moisCi')} valeur={fcfa(ceMois)} detail={vMois === undefined ? undefined : t('chiffres.vsMois', { variation: signe(vMois) })} tendance={vMois === undefined ? 'neutre' : vMois >= 0 ? 'hausse' : 'baisse'} />
      </Grille>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <CartePro titre={t('evolution')} description={t('evolutionSous')}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <CourbeRevenus points={points} />
            {v6 !== undefined && (
              <span className="flex flex-none flex-col items-center gap-0.5 rounded-lg bg-success-wash px-3 py-2.5 text-center sm:w-[120px]">
                <TrendingUp className="size-5 text-success" aria-hidden />
                <b className="text-titre-sm font-extrabold text-success">{signe(v6)}</b>
                <span className="text-xs text-muted-foreground">{t('vs6Mois')}</span>
              </span>
            )}
          </div>
        </CartePro>
        <CartePro titre={t('solde')}>
          <b className="text-titre-lg font-extrabold tracking-[-0.02em] text-foreground">{fcfa(g.disponible)}</b>
          {g.retire > 0 && <span className="text-meta text-muted-foreground">{t('dejaRetire', { montant: fcfa(g.retire) })}</span>}
          <Button disabled={g.disponible <= 0} onClick={() => setRetrait(true)} className="self-start">
            <Landmark aria-hidden /> {t('retirerFonds')}
          </Button>
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <b className="text-sm text-foreground">{t('modeRetrait')}</b>
            <Rangee
              compacte
              debut={moi.encaissement && moi.encaissement.moyen !== 'carte' ? <LogoMarque marque={moi.encaissement.moyen} className="size-9 rounded-lg" /> : <Pastille icone={Smartphone} ton="bleu" carree />}
              titre={t('mobileMoney')}
              detail={moi.encaissement ? `${tc(`consultation.moyens.${moi.encaissement.moyen}`)} · ${moi.encaissement.compte}` : t('aucunCompte')}
              fin={
                <Button asChild variant="link" size="sm">
                  <Lien to={ROUTES.espaceConsultant.parametres('encaissement')}>{t('modifier')}</Lien>
                </Button>
              }
            />
          </div>
        </CartePro>
      </div>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <CartePro
          titre={t('transactions')}
          action={
            <Button asChild variant="link" size="sm">
              <Lien to={`${ROUTES.espaceConsultant.revenus}?vue=historique`}>
                {t('voirTout')} <ArrowRight aria-hidden />
              </Lien>
            </Button>
          }
        >
          {transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('videTexte')}</p>
          ) : (
            <div>
              {transactions.map((x) => (
                <Lien key={x.id} to={x.vers} className="block no-underline hover:bg-row-hover">
                  <Rangee
                    compacte
                    debut={<Pastille icone={x.etat === 'paye' ? CircleCheck : x.etat === 'attente' ? Hourglass : RotateCcw} ton={x.etat === 'paye' ? 'vert' : x.etat === 'attente' ? 'ambre' : 'gris'} carree />}
                    titre={x.titre}
                    detail={`${x.client} · ${formaterDate(x.le, 'jourMois')}`}
                    fin={
                      <span className="flex flex-col items-end text-right">
                        <b className={x.etat === 'paye' ? 'text-sm text-success' : 'text-sm text-foreground'}>{x.etat === 'paye' ? `+ ${fcfa(x.montant)}` : fcfa(x.montant)}</b>
                        {x.etat !== 'paye' && <span className="text-xs text-muted-foreground">{x.etat === 'attente' ? t('enAttente') : t('rembourse')}</span>}
                      </span>
                    }
                  />
                </Lien>
              ))}
            </div>
          )}
        </CartePro>
        <CartePro titre={t('repartition')}>
          {totalParts === 0 ? (
            <p className="text-sm text-muted-foreground">{t('videTexte')}</p>
          ) : (
            <Repartition parts={parts} total={totalParts} />
          )}
        </CartePro>
        <CartePro titre={t('actions.titre')}>
          <div className="flex flex-col gap-2">
            {[
              { icone: History, libelle: t('actions.historique'), vers: `${ROUTES.espaceConsultant.revenus}?vue=historique` },
              { icone: Smartphone, libelle: t('actions.encaissement'), vers: ROUTES.espaceConsultant.parametres('encaissement') },
              { icone: BarChart3, libelle: t('actions.statistiques'), vers: ROUTES.espaceConsultant.statistiques },
            ].map((a) => (
              <Button key={a.libelle} asChild variant="outline" className="h-auto min-h-10 justify-start py-2 text-left whitespace-normal">
                <Lien to={a.vers}>
                  <a.icone aria-hidden /> {a.libelle}
                </Lien>
              </Button>
            ))}
          </div>
        </CartePro>
      </div>
      <CartePro titre={t('securite.titre')} titreMasque>
        <Rangee compacte debut={<Pastille icone={ShieldCheck} ton="vert" />} titre={t('securite.titre')} detail={t('securite.texte')} />
      </CartePro>
      {retrait && <FenetreRetrait moi={moi} disponible={g.disponible} onFermer={() => setRetrait(false)} />}
    </div>
  )
}

/** L'évolution des revenus encaissés, mois par mois (une aire bleue). */
function CourbeRevenus({ points }: { points: { mois: string; revenus: number }[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus' })
  const config = { revenus: { label: t('revenusMois'), color: 'var(--color-chart-1)' } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto h-52 w-full min-w-0 flex-1">
      <AreaChart data={points} margin={{ left: 0, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mois" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={52} tickFormatter={(v: number) => (v >= 1_000_000 ? `${num(Math.round(v / 100_000) / 10)} M` : v >= 1000 ? `${num(Math.round(v / 1000))} k` : num(v))} />
        <ChartTooltip content={<ChartTooltipContent formatter={(v) => fcfa(Number(v))} />} />
        <Area dataKey="revenus" type="monotone" stroke="var(--color-revenus)" fill="var(--color-revenus)" fillOpacity={0.12} strokeWidth={2} dot />
      </AreaChart>
    </ChartContainer>
  )
}

/** La répartition des revenus (un anneau) et sa légende : consultations, formations, packs, missions. */
function Repartition({ parts, total }: { parts: Record<(typeof PARTS_REVENUS)[number], number>; total: number }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus' })
  const { t: tc } = useTranslation()
  const nom = (p: (typeof PARTS_REVENUS)[number]) => (p === 'mission' ? t('missions') : tc(`consultation.typesServicePluriel.${p}`))
  const donnees = PARTS_REVENUS.filter((p) => parts[p] > 0).map((p) => ({ part: p, nom: nom(p), valeur: parts[p] }))
  const config = Object.fromEntries(PARTS_REVENUS.map((p) => [p, { label: nom(p), color: COULEURS[p] }])) satisfies ChartConfig
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <ChartContainer config={config} className="aspect-square h-40">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(v, n) => `${n} : ${fcfa(Number(v))}`} />} />
            <Pie data={donnees} dataKey="valeur" nameKey="nom" innerRadius={48} outerRadius={70} strokeWidth={2}>
              {donnees.map((d) => (
                <Cell key={d.part} fill={COULEURS[d.part]} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <span className="pointer-events-none absolute inset-0 grid place-items-center text-center text-xs font-extrabold text-foreground">{fcfa(total)}</span>
      </div>
      <ul className="flex w-full min-w-0 flex-col gap-1.5">
        {PARTS_REVENUS.map((p) => (
          <li key={p} className="flex items-center justify-between gap-2 text-meta">
            <span className="flex min-w-0 items-center gap-2 text-foreground">
              <span aria-hidden className={cn('size-2.5 flex-none rounded-full', PASTILLES[p])} />
              {nom(p)}
            </span>
            <b className="text-foreground">{pct(parts[p] / total)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Tous les paiements reçus (avec leur facture) et les retraits. */
function Historique({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus' })
  const { t: tc } = useTranslation()
  const paiements = useCollection('paiementsConsultation')
    .filter((p) => p.expertId === moi.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const retraits = useCollection('retraits')
    .filter((r) => r.expertId === moi.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace titre={t('historique.titre')} sousTitre={t('historique.sousTitre')} miettes={[{ label: t('titre'), to: ROUTES.espaceConsultant.revenus }, { label: t('historique.titre') }]} />
      <CartePro titre={t('paiements', { count: paiements.length })}>
        {paiements.length === 0 ? (
          <EmptyState titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
        ) : (
          <div>
            {paiements.map((p) => (
              <Rangee
                key={p.id}
                titre={p.libelle}
                detail={[p.clientNom, formaterDate(p.le, 'abregee'), tc(`consultation.moyens.${p.moyen}`), p.reference].join(' · ')}
                fin={
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="flex flex-col items-end text-right">
                      <b className="text-sm text-foreground">{fcfa(p.montant)}</b>
                      <span className="text-xs text-muted-foreground">{p.statut === 'paye' ? t('net', { montant: fcfa(p.montant - p.commission) }) : '—'}</span>
                    </span>
                    <BadgePaiement statut={p.statut} />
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
      <CartePro titre={t('retraits')}>
        {retraits.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('aucunRetrait')}</p>
        ) : (
          <div>
            {retraits.map((r) => (
              <Rangee key={r.id} debut={r.moyen === 'carte' ? <Pastille icone={Wallet} ton="vert" /> : <LogoMarque marque={r.moyen} className="size-10 rounded-lg" />} titre={t('retraitVers', { moyen: tc(`consultation.moyens.${r.moyen}`), compte: r.compte })} detail={t('retraitLe', { date: formaterDate(r.le, 'abregee') })} fin={<b className="text-sm text-foreground">{fcfa(r.montant)}</b>} />
            ))}
          </div>
        )}
      </CartePro>
    </div>
  )
}

/** « Retirer mes fonds » : le montant (au plus le disponible) vers son Mobile Money ; simulé, il arrive sous 48 heures. */
function FenetreRetrait({ moi, disponible, onFermer }: { moi: Expert; disponible: number; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus.retrait' })
  const { t: tc } = useTranslation()
  const [montant, setMontant] = useState(String(disponible))
  const [moyen, setMoyen] = useState<MoyenPaiement>(moi.encaissement?.moyen === 'orange' ? 'orange' : 'mtn')
  const [numero, setNumero] = useState(moi.encaissement?.compte ?? '')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const valeur = Number(montant.replace(/\s/g, ''))
  const erreurs = { montant: !(valeur >= 1000 && valeur <= disponible) ? t('erreurMontant', { max: fcfa(disponible) }) : undefined, numero: !numeroValide(numero) ? t('erreurNumero') : undefined }
  const envoyer = async () => {
    setEssai(true)
    if (erreurs.montant || erreurs.numero) return
    setEnvoi(true)
    try {
      await retirerGains(moi, valeur, moyen, numero)
      toast.success(t('fait', { montant: fcfa(valeur) }))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('sousTitre')}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('bouton', { montant: fcfa(valeur || 0) })}
          </Button>
        </>
      }
    >
      <Champ id="ret-montant" label={t('montant')} requis aide={t('disponible', { montant: fcfa(disponible) })} erreur={essai ? erreurs.montant : undefined}>
        <ChampTexte id="ret-montant" inputMode="numeric" value={montant} onChange={(e) => setMontant(e.target.value.replace(/[^\d\s]/g, ''))} />
      </Champ>
      <RadioGroup value={moyen} onValueChange={(v) => setMoyen(v as MoyenPaiement)} aria-label={t('vers')} className="grid gap-2.5 sm:grid-cols-2">
        {(['mtn', 'orange'] as const).map((m) => (
          <RadioGroupCard key={m} value={m} className="gap-2.5 px-3.5 py-3">
            <LogoMarque marque={m} className="size-6 rounded-md" />
            <b className="text-sm">{tc(`consultation.moyens.${m}`)}</b>
          </RadioGroupCard>
        ))}
      </RadioGroup>
      <Champ id="ret-numero" label={t('numero')} requis erreur={essai ? erreurs.numero : undefined}>
        <ChampTelephone id="ret-numero" value={numero} onChange={(e) => setNumero(e.target.value)} />
      </Champ>
      <Encadre ton="attention">{t('simule')}</Encadre>
    </Fenetre>
  )
}
