import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { data } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ReglagesNotifications } from '@/modules/compte/mon-espace/components/ParametresCompte'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { Compte } from '@/modules/ecole/espace-pro/components/parametres/Compte'
import { Securite } from '@/modules/compte/auth/components/Securite'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { CaseACocher, Champ, ChampTelephone, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { ListeNotifications } from '@/shared/blocs/Notifications'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import type { Expert, ModeIntervention } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dureeEnClair, DUREES_SEANCE, MODES_INTERVENTION } from '@/shared/utils/consultation'
import { aChange } from '@/shared/utils/modifications'
import { SUJETS_NOTIFICATION_CONSULTANT } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'
import { formaterNumero, numeroLocal, numeroValide } from '@/shared/utils/telephone'

const ONGLETS = ['securite', 'notifications', 'encaissement', 'preferences'] as const
type Onglet = (typeof ONGLETS)[number] | 'compte'
const MOYENS = ['mtn', 'orange'] as const

/**
 * Paramètres du consultant (canevas, page 5) : Compte et Sécurité (ceux de
 * l'espace pro, un seul code), Notifications (la liste, la cloche y mène ; un lien vers
 * leurs réglages SMS / e-mail, rangés dans Préférences, 2026-12-28), Encaissement (où YIBOLO verse ses gains) et
 * Préférences (la durée et les modes proposés quand il crée un service).
 */
export function ParametresConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} onglets />}>
      <Page />
    </ChargementDonnees>
  )
}

function Page() {
  const { t } = useTranslation('consultant', { keyPrefix: 'parametres' })
  const { tab } = useParams({ strict: false }) as { tab?: string }
  const onglet: Onglet = ONGLETS.find((o) => o === tab) ?? 'compte'
  const moi = useMoiConsultant()
  const { account } = useSession()
  if (!moi) return <MessagePage type="404" />
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        miettes={[{ label: t('titre'), to: ROUTES.espaceConsultant.parametres() }, ...(onglet !== 'compte' ? [{ label: t(`onglets.${onglet}`) }] : [])]}
        onglets={[{ label: t('onglets.compte'), to: ROUTES.espaceConsultant.parametres() }, ...ONGLETS.map((o) => ({ label: t(`onglets.${o}`), to: ROUTES.espaceConsultant.parametres(o) }))]}
      />
      {onglet === 'compte' && <Compte />}
      {onglet === 'securite' && <Securite />}
      {onglet === 'notifications' && account && <ListeNotifications compteId={account.id} adresse={ROUTES.espaceConsultant.parametres('notifications')} reglages={ROUTES.espaceConsultant.parametres('preferences')} />}
      {onglet === 'encaissement' && <Encaissement key={moi.encaissement?.compte ?? ''} moi={moi} />}
      {onglet === 'preferences' && (
        <>
          <ReglagesNotifications sujets={SUJETS_NOTIFICATION_CONSULTANT} />
          <Preferences key={JSON.stringify(moi.preferences ?? {})} moi={moi} />
        </>
      )}
    </div>
  )
}

/** Où YIBOLO verse ses gains : MTN Mobile Money ou Orange Money, et le numéro. Repris quand il retire ses gains. */
function Encaissement({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'parametres.encaissement' })
  const { t: tc } = useTranslation()
  const depart = { moyen: moi.encaissement?.moyen === 'orange' ? 'orange' : 'mtn', numero: moi.encaissement ? numeroLocal(moi.encaissement.compte) : '' }
  const [moyen, setMoyen] = useState(depart.moyen)
  const [numero, setNumero] = useState(depart.numero)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const modifie = aChange({ moyen, numero }, depart)
  const erreur = essai && !numeroValide(numero) ? t('erreurNumero') : undefined
  const enregistrer = async () => {
    setEssai(true)
    if (!numeroValide(numero)) return
    setEnvoi(true)
    try {
      await data.update('experts', moi.id, { encaissement: { moyen: moyen as (typeof MOYENS)[number], compte: formaterNumero(numero) } })
      toast.success(t('enregistre'))
      setEssai(false)
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <>
      <CartePro titre={t('titre')} description={t('description')}>
        <div className="flex flex-col gap-4">
          <RadioGroup value={moyen} onValueChange={setMoyen} aria-label={t('moyen')} className="grid gap-2.5 sm:grid-cols-2">
            {MOYENS.map((m) => (
              <RadioGroupCard key={m} value={m} className="gap-2.5 px-3.5 py-3">
                <LogoMarque marque={m} className="size-6 rounded-md" />
                <b className="text-sm">{tc(`consultation.moyens.${m}`)}</b>
              </RadioGroupCard>
            ))}
          </RadioGroup>
          <Champ id="enc-numero" label={t('numero')} requis erreur={erreur}>
            <ChampTelephone id="enc-numero" value={numero} onChange={(e) => setNumero(e.target.value)} aria-invalid={!!erreur || undefined} />
          </Champ>
          <Encadre ton="info">{t('info')}</Encadre>
        </div>
      </CartePro>
      <PiedFormulaire modifie={modifie}>
        <Button variant="outline" disabled={!modifie} onClick={() => (setMoyen(depart.moyen), setNumero(depart.numero), setEssai(false))}>
          {t('annuler')}
        </Button>
        <Button disabled={!modifie} loading={envoi} onClick={() => void enregistrer()}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
    </>
  )
}

/** Les valeurs proposées quand il crée un service : la durée d'une consultation et ses modes d'intervention. */
function Preferences({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'parametres.preferences' })
  const { t: tc } = useTranslation()
  const depart = { duree: String(moi.preferences?.duree ?? 60), modes: moi.preferences?.modes ?? moi.modes ?? [] }
  const [duree, setDuree] = useState(depart.duree)
  const [modes, setModes] = useState<ModeIntervention[]>(depart.modes)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const modifie = aChange({ duree, modes }, depart)
  const erreur = essai && modes.length === 0 ? t('erreurModes') : undefined
  const libelle = (m: number) => {
    const d = dureeEnClair(m)
    return d.cle === 'jours' ? tc('consultation.duree.jours', { count: d.n }) : tc(`consultation.duree.${d.cle}`, { n: d.n })
  }
  const enregistrer = async () => {
    setEssai(true)
    if (modes.length === 0) return
    setEnvoi(true)
    try {
      await data.update('experts', moi.id, { preferences: { duree: Number(duree), modes } })
      toast.success(t('enregistre'))
      setEssai(false)
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <>
      <CartePro titre={t('titre')} description={t('description')}>
        <div className="flex flex-col gap-4">
          <Champ id="pref-duree" label={t('duree')}>
            <ListeDeroulante id="pref-duree" valeur={duree} onChange={setDuree} options={DUREES_SEANCE.map((m) => ({ value: String(m), label: libelle(m) }))} grand />
          </Champ>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-bold text-foreground">{t('modes')}</legend>
            {MODES_INTERVENTION.map((m) => (
              <CaseACocher key={m} label={tc(`consultation.modes.${m}`)} checked={modes.includes(m)} onCheckedChange={(c) => setModes(MODES_INTERVENTION.filter((x) => (x === m ? c === true : modes.includes(x))))} />
            ))}
            {erreur && <p className="text-xs font-semibold text-destructive">{erreur}</p>}
          </fieldset>
          <Encadre ton="info">
            {t('reservations')}{' '}
            <Lien to={ROUTES.espaceConsultant.disponibilites} className="font-semibold text-primary underline">
              {t('voirDisponibilites')}
            </Lien>
          </Encadre>
        </div>
      </CartePro>
      <PiedFormulaire modifie={modifie}>
        <Button variant="outline" disabled={!modifie} onClick={() => (setDuree(depart.duree), setModes(depart.modes), setEssai(false))}>
          {t('annuler')}
        </Button>
        <Button disabled={!modifie} loading={envoi} onClick={() => void enregistrer()}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
    </>
  )
}
