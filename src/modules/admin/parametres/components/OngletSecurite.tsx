import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Circle, KeyRound, Monitor, ShieldCheck, ShieldOff, Smartphone } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { data, newId } from '@/modules/admin/donnees'
import { masquerNumero } from '@/shared/utils/telephone'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Switch } from '@/shared/shadcn/switch'
import type { Administrateur } from '@/modules/admin/types'
import { cn } from '@/shared/utils/cn'
import { protegerMotDePasse, verifierMotDePasse } from '@/shared/utils/motDePasse'
import { horodatage } from '@/shared/utils/dates'
import { appareilActuel } from '../parametresOnglets'
import { enregistrerReglages, reglagesDe, type ActiviteSecurite } from '../reglagesAdmin'
import { Champ, GrilleChamps } from './Formulaire'

/** Les règles du nouveau mot de passe (affichées ✓ / ○ pendant la saisie). */
const REGLES = [
  { cle: 'longueur', ok: (v: string) => v.length >= 8 },
  { cle: 'majuscule', ok: (v: string) => /[A-Z]/.test(v) },
  { cle: 'chiffre', ok: (v: string) => /\d/.test(v) },
  { cle: 'special', ok: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const

const schema = z
  .object({
    actuel: z.string().min(1, 'securite.erreurs.actuel'),
    nouveau: z.string().refine((v) => REGLES.every((r) => r.ok(v)), 'securite.erreurs.regles'),
    confirmation: z.string(),
  })
  .refine((v) => v.confirmation === v.nouveau, { path: ['confirmation'], message: 'securite.erreurs.confirmation' })
type Valeurs = z.infer<typeof schema>
type CleErreur = 'securite.erreurs.actuel' | 'securite.erreurs.regles' | 'securite.erreurs.confirmation' | 'securite.erreurs.incorrect'

/**
 * Paramètres › Sécurité : changement du mot de passe (l'actuel est vérifié),
 * double authentification, session actuelle, activité de sécurité récente.
 */
export function OngletSecurite({ moi }: { moi: Administrateur }) {
  const { t } = useTranslation('admin-parametres')
  const [enCours, setEnCours] = useState(false)
  const [bascule, setBascule] = useState(false)
  const { register, handleSubmit, formState, setError, reset, control } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: { actuel: '', nouveau: '', confirmation: '' } })
  const nouveau = useWatch({ control, name: 'nouveau' })
  const activite = reglagesDe(moi).activiteSecurite ?? []
  const deuxFacteurs = moi.doubleAuthentification ?? false
  const appareil = appareilActuel()
  const nomAppareil = appareil.navigateur && appareil.systeme ? t('securite.appareil', { navigateur: appareil.navigateur, systeme: appareil.systeme }) : t('securite.appareilInconnu')

  const erreur = (champ: keyof Valeurs) => {
    const m = formState.errors[champ]?.message
    return m ? t(m as CleErreur) : undefined
  }
  const aria = (champ: keyof Valeurs) => ({ 'aria-invalid': !!formState.errors[champ], 'aria-describedby': formState.errors[champ] ? `securite-${champ}-erreur` : undefined })
  const ajouterActivite = (type: ActiviteSecurite['type']) => [{ id: newId('secu'), type, quand: horodatage() }, ...activite].slice(0, 20)

  const changerMotDePasse = handleSubmit(async (v) => {
    setEnCours(true)
    try {
      if (!(await verifierMotDePasse(moi.motDePasse, v.actuel))) {
        setError('actuel', { message: 'securite.erreurs.incorrect' })
        return
      }
      await data.update('administrateurs', moi.id, { motDePasse: await protegerMotDePasse(v.nouveau) })
      await enregistrerReglages(moi.id, { activiteSecurite: ajouterActivite('motDePasse') })
      reset()
      toast.success(t('securite.succes'))
    } catch (e) {
      console.error(e)
      toast.error(t('pied.erreur'))
    } finally {
      setEnCours(false)
    }
  })

  const basculerDeuxFacteurs = async (on: boolean) => {
    setBascule(true)
    try {
      await data.update('administrateurs', moi.id, { doubleAuthentification: on })
      await enregistrerReglages(moi.id, { activiteSecurite: ajouterActivite(on ? 'deuxFacteursActivee' : 'deuxFacteursDesactivee') })
      toast.success(t(on ? 'securite.deuxFacteurs.activeeMessage' : 'securite.deuxFacteurs.desactiveeMessage'))
    } catch (e) {
      console.error(e)
      toast.error(t('pied.erreur'))
    } finally {
      setBascule(false)
    }
  }

  const ICONES = { motDePasse: { icone: KeyRound, ton: 'gris' }, deuxFacteursActivee: { icone: ShieldCheck, ton: 'bleu' }, deuxFacteursDesactivee: { icone: ShieldOff, ton: 'ambre' } } as const

  return (
    <>
      <CarteSection id="mot-de-passe" titre={t('securite.motDePasse')}>
        <form onSubmit={changerMotDePasse} noValidate className="flex flex-col gap-3.5">
          <GrilleChamps>
            <Champ id="securite-actuel" label={t('securite.actuel')} erreur={erreur('actuel')}>
              <Input id="securite-actuel" type="password" autoComplete="current-password" {...aria('actuel')} {...register('actuel')} />
            </Champ>
            <span className="hidden md:block" />
            <Champ id="securite-nouveau" label={t('securite.nouveau')} erreur={erreur('nouveau')}>
              <Input id="securite-nouveau" type="password" autoComplete="new-password" {...aria('nouveau')} {...register('nouveau')} />
            </Champ>
            <Champ id="securite-confirmation" label={t('securite.confirmation')} erreur={erreur('confirmation')}>
              <Input id="securite-confirmation" type="password" autoComplete="new-password" {...aria('confirmation')} {...register('confirmation')} />
            </Champ>
          </GrilleChamps>
          <ul aria-label={t('securite.reglesAria')} className="flex flex-wrap gap-x-[18px] gap-y-2">
            {REGLES.map((r) => {
              const ok = r.ok(nouveau)
              const Icone = ok ? Check : Circle
              return (
                <li key={r.cle} className={cn('flex items-center gap-1.5 text-sm', ok ? 'font-bold text-success' : 'text-muted-foreground')}>
                  <Icone className="size-3.5" aria-hidden />
                  {t(`securite.regles.${r.cle}`)}
                  <span className="sr-only">{t(ok ? 'securite.respectee' : 'securite.nonRespectee')}</span>
                </li>
              )
            })}
          </ul>
          <Button type="submit" className="self-start" loading={enCours}>
            {t('securite.mettreAJour')}
          </Button>
        </form>
      </CarteSection>

      <CarteSection id="double-authentification" titre={t('securite.deuxFacteurs.titre')}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="text-ui">{t('securite.deuxFacteurs.code')}</b>
            <span className="text-xs font-medium text-muted-foreground">{t('securite.deuxFacteurs.aide', { telephone: masquerNumero(moi.telephone) })}</span>
          </span>
          <span className="text-meta font-bold" aria-hidden>
            {t(deuxFacteurs ? 'securite.deuxFacteurs.activee' : 'securite.deuxFacteurs.desactivee')}
          </span>
          <Switch checked={deuxFacteurs} disabled={bascule} onCheckedChange={(on) => void basculerDeuxFacteurs(on)} aria-label={t('securite.deuxFacteurs.aria')} />
        </div>
      </CarteSection>

      <CarteSection id="sessions" titre={t('securite.sessions')}>
        <div>
          <Rangee
            debut={<Pastille icone={appareil.mobile ? Smartphone : Monitor} ton="gris" />}
            titre={nomAppareil}
            detail={t('securite.derniereConnexion', { quand: moi.derniereConnexion })}
            fin={<Badge variant="green">{t('securite.sessionActuelle')}</Badge>}
          />
        </div>
      </CarteSection>

      <CarteSection id="activite-securite" titre={t('securite.activite')}>
        <div>
          {activite.map((a) => (
            <Rangee key={a.id} debut={<Pastille icone={ICONES[a.type].icone} ton={ICONES[a.type].ton} />} titre={t(`securite.types.${a.type}`)} detail={a.quand} />
          ))}
          <Rangee debut={<Pastille icone={Check} ton="vert" />} titre={t('securite.types.connexion')} detail={`${moi.derniereConnexion} · ${nomAppareil}`} />
        </div>
      </CarteSection>
    </>
  )
}
