import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck } from 'lucide-react'
import { useCollection } from '@/data'
import { useConsultantPublic } from '@/data/hooks'
import { ChampsPaiement } from '@/modules/consultation/consultants/components/ChampsPaiement'
import { ChoixCreneau } from '@/modules/consultation/consultants/components/ChoixCreneau'
import { RecapReservation } from '@/modules/consultation/consultants/components/RecapReservation'
import { useClient } from '@/modules/consultation/consultants/hooks/useClient'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { erreursPaiement, numeroDuPaiement, SAISIE_VIDE } from '@/modules/consultation/consultants/paiementClient'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { BarreEtapes, CaseACocher, Champ, ChampTexte, Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { ModeIntervention, RendezVous } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { MODES_INTERVENTION } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { mesConsultationsDe, reserver } from '@/shared/utils/rendezVous'
import { creneauxLibres, dureeReservee, montantDe, reservable } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const ETAPES = ['service', 'creneau', 'confirmation', 'paiement'] as const

/**
 * « Réserver » (canevas, page 6) : un service à prix fixe, un créneau libre de
 * ses disponibilités, le mode d'intervention, puis le paiement (simulé, 10 %
 * pour YIBOLO) ; le rendez-vous est confirmé et le reçu s'affiche. Le
 * consultant et le client sont prévenus.
 */
export function Reserver() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Reservation />
      </ChargementDonnees>
    </div>
  )
}

function Reservation() {
  const { t } = useTranslation('consultation', { keyPrefix: 'reserver' })
  const { t: tr } = useTranslation('consultation')
  const { t: tc } = useTranslation()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const [params] = useParametresRecherche()
  const client = useClient(id)
  const c = useConsultantPublic(id)
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === id)
  const navigate = useNavigate()
  const [maintenant] = useState(() => new Date())
  const services = c?.services.filter(reservable) ?? []
  const [etape, setEtape] = useState(0)
  const [serviceId, setServiceId] = useState(() => services.find((s) => s.id === params.get('service'))?.id ?? services[0]?.id ?? '')
  const [creneau, setCreneau] = useState<string[]>([])
  const service = services.find((s) => s.id === serviceId)
  const [mode, setMode] = useState<ModeIntervention | ''>(() => (service?.modes.length === 1 ? service.modes[0]! : ''))
  const [adresse, setAdresse] = useState('')
  const [message, setMessage] = useState('')
  const [saisie, setSaisie] = useState(SAISIE_VIDE)
  const [accepte, setAccepte] = useState(false)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [recu, setRecu] = useState<{ r: RendezVous } | null>(null)
  const textes = useTextesService()
  const paiements = useCollection('paiementsConsultation')

  if (!c || !client) return <MessagePage type="404" />
  if (client.soiMeme)
    return (
      <Carte className="gap-3 p-5">
        <p className="text-sm text-muted-foreground">{t('soiMeme')}</p>
        <Button asChild variant="secondary" className="self-start">
          <Lien to={ROUTES.consultant(c.id)}>{t('retourPage')}</Lien>
        </Button>
      </Carte>
    )

  const libres = service ? creneauxLibres(dispo, rendezVous, dureeReservee(service), maintenant) : []
  const quand = creneau[0]
  const erreurs = essai ? erreursPaiement(saisie, maintenant) : {}
  const erreursAffichees = Object.fromEntries(Object.entries(erreurs).map(([k, v]) => [k, tr(`paiement.erreurs.${v}`)]))
  const peutContinuer = [!!service, !!quand, !!mode && (mode !== 'surSite' || adresse.trim().length >= 5), accepte][etape]

  const suivant = async () => {
    if (etape < 3) {
      if (!peutContinuer) return void toast.error(t(`erreurs.${ETAPES[etape]}`))
      return setEtape(etape + 1)
    }
    setEssai(true)
    if (Object.keys(erreursPaiement(saisie, maintenant)).length || !accepte || !service || !quand || !mode) return void (!accepte && toast.error(t('erreurs.paiement')))
    setEnvoi(true)
    try {
      const r = await reserver(
        {
          clientCompteId: client.compte.id,
          clientNom: client.nom,
          clientType: client.type,
          expertId: c.id,
          serviceId: service.id,
          titre: service.titre,
          quand,
          duree: dureeReservee(service),
          mode,
          adresse: mode === 'presentiel' ? service.adresse : mode === 'surSite' ? adresse.trim() : undefined,
          montant: montantDe(service),
          message: message.trim() || undefined,
        },
        saisie.moyen,
        numeroDuPaiement(saisie),
        client.compte,
      )
      setRecu({ r })
      window.scrollTo(0, 0)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }

  const ariane = <Ariane items={[{ label: tr('ariane'), to: ROUTES.consultation }, { label: c.nom, to: ROUTES.consultant(c.id) }, { label: t('titre') }]} />

  if (recu) {
    const p = paiements.find((x) => x.rendezVousId === recu.r.id)
    return (
      <>
        {ariane}
        <Carte className="items-center gap-3 p-6 text-center">
          <CircleCheck className="size-14 fill-success text-card" aria-hidden />
          <h1 className="text-titre-sm font-extrabold text-foreground">{t('recu.titre')}</h1>
          <p className="max-w-[520px] text-sm text-muted-foreground">{t('recu.texte', { consultant: c.nom })}</p>
          <dl className="mt-2 flex w-full max-w-[520px] flex-col text-left">
            {[
              [t('recu.reference'), recu.r.reference],
              [t('recu.service'), recu.r.titre],
              [t('recu.quand'), `${formaterDate(recu.r.quand, 'longue')}, ${formaterDate(recu.r.quand, 'heure')}`],
              [t('recu.mode'), tc(`consultation.modes.${recu.r.mode}`)],
              ...(recu.r.adresse ? [[t('recu.lieu'), recu.r.adresse]] : []),
              [t('recu.montant'), fcfa(recu.r.montant)],
              ...(p ? [[t('recu.paye'), `${tc(`consultation.moyens.${p.moyen}`)} · ${p.compte} · ${p.reference}`]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-x-4 border-t border-border py-2.5 text-sm">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-semibold break-words text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Lien to={mesConsultationsDe(client.compte, 'rendez-vous', recu.r.id)}>{t('recu.voir')}</Lien>
            </Button>
            {p && (
              <Button asChild variant="secondary">
                <Lien to={mesConsultationsDe(client.compte, 'recu', p.id)}>{t('recu.telecharger')}</Lien>
              </Button>
            )}
            <Button asChild variant="secondary">
              <Lien to={ROUTES.consultant(c.id)}>{t('retourPage')}</Lien>
            </Button>
          </div>
        </Carte>
      </>
    )
  }

  return (
    <>
      {ariane}
      <GrilleFiche aside={<RecapReservation c={c} service={service} quand={quand} mode={mode || undefined} />}>
        <Carte className="gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h1>
            <p className="text-sm text-muted-foreground">{t('sousTitre')}</p>
          </div>
          <BarreEtapes nombre={4} courante={etape} noms={ETAPES.map((e) => t(`etapes.${e}`))} />
          {etape === 0 &&
            (services.length === 0 ? (
              <Encadre ton="info">{t('aucunService')}</Encadre>
            ) : (
              <RadioGroup value={serviceId} onValueChange={(v) => (setServiceId(v), setCreneau([]), setMode(''))} aria-label={t('etapes.service')} className="flex flex-col gap-2.5">
                {services.map((s) => (
                  <RadioGroupCard key={s.id} value={s.id} className="items-start gap-3 px-4 py-3.5">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                      <span className="text-meta font-bold text-primary-strong">{textes.type(s)}</span>
                      <b className="text-base break-words">{s.titre}</b>
                      <span className="text-meta text-muted-foreground">{textes.dureeDe(s)}</span>
                    </span>
                    <b className="shrink-0 text-sm">{textes.prix(s)}</b>
                  </RadioGroupCard>
                ))}
              </RadioGroup>
            ))}
          {etape === 1 && (
            <div className="flex flex-col gap-3">
              <TitreCarte niveau={2} className="text-base">
                {t('choisirCreneau')}
              </TitreCarte>
              <ChoixCreneau creneaux={libres} valeur={creneau} onChange={setCreneau} />
              <p className="text-xs text-muted-foreground">{t('annulation', { n: dispo?.annulation ?? 24 })}</p>
            </div>
          )}
          {etape === 2 && service && (
            <div className="flex flex-col gap-4">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-bold text-foreground">
                  {t('mode')} <span className="text-destructive">*</span>
                </legend>
                <RadioGroup value={mode} onValueChange={(v) => setMode(v as ModeIntervention)} aria-label={t('mode')} className="grid gap-2.5 sm:grid-cols-3">
                  {MODES_INTERVENTION.filter((m) => service.modes.includes(m)).map((m) => (
                    <RadioGroupCard key={m} value={m} className="px-3.5 py-3">
                      <b className="text-sm">{tc(`consultation.modes.${m}`)}</b>
                    </RadioGroupCard>
                  ))}
                </RadioGroup>
              </fieldset>
              {mode === 'presentiel' && service.adresse && <Encadre ton="info">{t('adresseConsultant', { adresse: service.adresse })}</Encadre>}
              {mode === 'enLigne' && <Encadre ton="info">{t('enLigneInfo')}</Encadre>}
              {mode === 'surSite' && (
                <Champ id="r-adresse" label={t('adresse')} requis aide={t('adresseAide')}>
                  <ChampTexte id="r-adresse" maxLength={160} value={adresse} onChange={(e) => setAdresse(e.target.value)} />
                </Champ>
              )}
              <Champ id="r-message" label={t('message')} facultatif aide={t('messageAide')}>
                <Textarea id="r-message" rows={3} maxLength={600} value={message} onChange={(e) => setMessage(e.target.value)} />
              </Champ>
            </div>
          )}
          {etape === 3 && service && (
            <div className="flex flex-col gap-4">
              <ChampsPaiement valeur={saisie} onChange={setSaisie} erreurs={erreursAffichees} />
              <CaseACocher label={t('conditions', { n: dispo?.annulation ?? 24 })} checked={accepte} onCheckedChange={(v) => setAccepte(v === true)} />
            </div>
          )}
          <PiedFormulaire modifie={etape > 0 && !recu}>
            <Button type="button" variant="secondary" onClick={() => (etape > 0 ? setEtape(etape - 1) : void navigate({ href: ROUTES.consultant(c.id) }))}>
              {etape > 0 ? t('precedent') : t('annuler')}
            </Button>
            <Button type="button" onClick={() => void suivant()} loading={envoi} disabled={etape === 0 && services.length === 0}>
              {etape === 3 && service ? t('payer', { montant: fcfa(montantDe(service)) }) : t('continuer')}
            </Button>
          </PiedFormulaire>
        </Carte>
      </GrilleFiche>
    </>
  )
}
