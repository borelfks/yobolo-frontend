import { useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { aChange } from '@/shared/utils/modifications'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { majAdministrateur } from '@/modules/admin/equipe/equipeMembres'
import { useEmailPris } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { Champ, ChampTelephone } from '@/shared/blocs/Formulaire'
import { chiffresDuNumero, numeroValide, formaterNumero, numeroLocal } from '@/shared/utils/telephone'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { Administrateur } from '@/shared/types'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { GrilleChamps, PiedParametres } from './Formulaire'
import { imageParDefaut } from '@/shared/utils/photos'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'

const schema = z.object({
  nom: z.string().trim().min(3, 'compte.erreurs.nom'),
  telephone: z.string().refine(numeroValide, 'compte.erreurs.telephone'),
  email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'compte.erreurs.email'),
})
type Valeurs = z.infer<typeof schema>
type CleErreur = 'compte.erreurs.nom' | 'compte.erreurs.telephone' | 'compte.erreurs.email' | 'compte.erreurs.emailPris'

/** 2 Mo au plus pour la photo (comme le canevas). */
const TAILLE_MAX = 2 * 1024 * 1024

const lireFichier = (f: File) =>
  new Promise<string>((ok, ko) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = () => ko(r.error)
    r.readAsDataURL(f)
  })

/** Paramètres › Mon compte : photo, nom, téléphone, e-mail (enregistrés sur la ligne de l'administrateur), rôle en lecture seule. */
export function OngletCompte({ moi }: { moi: Administrateur }) {
  const emailPris = useEmailPris()
  const { t } = useTranslation('admin-parametres')
  const fichier = useRef<HTMLInputElement>(null)
  const [photo, setPhoto] = useState(moi.photo)
  const [enCours, setEnCours] = useState(false)
  const depart = { nom: moi.nom, telephone: numeroLocal(moi.telephone), email: moi.email }
  const { register, handleSubmit, formState, setError, reset, watch } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  const erreur = (champ: keyof Valeurs) => {
    const m = formState.errors[champ]?.message
    return m ? t(m as CleErreur) : undefined
  }
  const aria = (champ: keyof Valeurs) => ({ 'aria-invalid': !!formState.errors[champ], 'aria-describedby': formState.errors[champ] ? `compte-${champ}-erreur` : undefined })

  const choisirPhoto = async (f: File | undefined) => {
    if (!f) return
    if (!['image/jpeg', 'image/png'].includes(f.type)) return void toast.error(t('compte.photoFormat'))
    if (f.size > TAILLE_MAX) return void toast.error(t('compte.photoTaille'))
    setPhoto(await lireFichier(f))
  }

  // Un nouveau numéro : le code envoyé dessus le confirme avant l'enregistrement (2026-12-28).
  const [aConfirmer, setAConfirmer] = useState<Valeurs | null>(null)
  const enregistrer = handleSubmit(async (v) => {
    const email = normaliserIdentifiant(v.email)
    if (emailPris(email, moi.id)) {
      setError('email', { message: 'compte.erreurs.emailPris' })
      return
    }
    if (chiffresDuNumero(v.telephone) !== chiffresDuNumero(moi.telephone)) return setAConfirmer(v)
    await sauver(v)
  })
  const sauver = async (v: Valeurs) => {
    const email = normaliserIdentifiant(v.email)
    setEnCours(true)
    try {
      await majAdministrateur(moi, { nom: v.nom.trim(), telephone: formaterNumero(v.telephone), email, photo })
      reset({ nom: v.nom.trim(), telephone: numeroLocal(v.telephone), email })
      toast.success(t('pied.succes'))
    } catch (e) {
      console.error(e)
      toast.error(t('pied.erreur'))
    } finally {
      setEnCours(false)
    }
  }

  const annuler = () => {
    reset(depart)
    setPhoto(moi.photo)
  }

  return (
    <form onSubmit={enregistrer} noValidate className="flex flex-col gap-2 md:gap-4">
      <CarteSection id="mon-compte" titre={t('compte.titre')}>
        <div className="flex flex-wrap items-center gap-3.5 border-y border-border py-3">
          <img src={photo || imageParDefaut('personne')} alt={t('compte.photoDe', { nom: moi.nom })} className="size-[72px] flex-none rounded-full object-cover" />
          <span className="flex flex-col items-start gap-1.5">
            <Button type="button" variant="secondary" size="sm" onClick={() => fichier.current?.click()}>
              {t('compte.changerPhoto')}
            </Button>
            <span className="text-xs font-medium text-muted-foreground">{t('compte.photoAide')}</span>
            <EntreeFichier ref={fichier} accept="image/jpeg,image/png" className="hidden" aria-label={t('compte.changerPhoto')} onChange={(e) => {
                const champ = e.target
                void choisirPhoto(champ.files?.[0]).finally(() => {
                  champ.value = ''
                })
              }}
            />
          </span>
        </div>
        <GrilleChamps>
          <Champ id="compte-nom" label={t('compte.nom')} erreur={erreur('nom')}>
            <Input id="compte-nom" autoComplete="name" {...aria('nom')} {...register('nom')} />
          </Champ>
          <Champ id="compte-telephone" label={t('compte.telephone')} erreur={erreur('telephone')}>
            <ChampTelephone taille="md" autoComplete="tel-national" id="compte-telephone" {...aria('telephone')} {...register('telephone')} />
          </Champ>
          <Champ id="compte-email" label={t('compte.email')} erreur={erreur('email')}>
            <Input id="compte-email" type="email" autoComplete="email" {...aria('email')} {...register('email')} />
          </Champ>
          <Champ id="compte-role" label={t('compte.role')}>
            <Input id="compte-role" value={t(`roles.${moi.role}`)} readOnly className="bg-muted" />
          </Champ>
        </GrilleChamps>
      </CarteSection>
      <PiedParametres onAnnuler={annuler} enCours={enCours} modifie={photo !== moi.photo || aChange(watch(), depart)} />
      <ConfirmerNumero
        telephone={aConfirmer ? formaterNumero(aConfirmer.telephone) : undefined}
        onFermer={() => setAConfirmer(null)}
        onVerifie={async () => {
          if (aConfirmer) await sauver(aConfirmer)
          setAConfirmer(null)
        }}
      />
    </form>
  )
}
