import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useOrganisation, useSession } from '@/modules/compte/auth/hooks/useSession'
import { chiffresDuNumero, formaterNumero, numeroPropre, numeroValide } from '@/shared/utils/telephone'
import { useComptes } from '@/data/hooks'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { data } from '@/data'
import { CaseACocher, Champ, ChampTelephone, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Lien } from '@/shared/ui/Lien'
import { lireImage, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'
import { CartePro, LigneReglage } from '@/shared/blocs/BlocsPro'
import { sansIndicatif } from '@/modules/ecole/espace-pro/proData'
import { aChange } from '@/shared/utils/modifications'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 7.1 Compte et accès : photo, nom, téléphone, e-mail (table `comptes`), rôle ; mot de passe et 2FA. */
export function Compte() {
  const { t } = useTranslation('pro', { keyPrefix: 'parametres.compte' })
  const { t: tp } = useTranslation('pro')
  const { t: tc } = useTranslation()
  const id = useId()
  const { account } = useSession()
  const organisation = useOrganisation()
  // Le nom d'un consultant est celui de sa pièce d'identité, vérifiée par YIBOLO : il ne se change pas ici.
  const consultant = organisation.genre === 'consultant'
  const [saisie, setSaisie] = useState<{ nom?: string; telephone?: string; email?: string; whatsapp?: boolean }>({})
  // Un nouveau numéro : le code envoyé dessus le confirme avant l'enregistrement (2026-12-28).
  const [aConfirmer, setAConfirmer] = useState(false)
  const comptes = useComptes()
  const [erreurs, setErreurs] = useState<{ nom?: string; telephone?: string; email?: string }>({})
  const [enCours, setEnCours] = useState(false)
  if (!account) return null
  const nom = saisie.nom ?? account.name
  const telephone = saisie.telephone ?? sansIndicatif(account.telephone)
  const email = saisie.email ?? account.identifiant
  const whatsapp = saisie.whatsapp ?? account.whatsapp ?? false
  const modifie = aChange({ nom, telephone, email, whatsapp }, { nom: account.name, telephone: sansIndicatif(account.telephone), email: account.identifiant, whatsapp: account.whatsapp ?? false })

  const changerPhoto = async (f: File) => {
    if (f.size > TAILLE_MAX_PHOTO) return void toast.error(t('photoTropLourde'))
    await data.update('comptes', account.id, { avatar: await lireImage(f) })
    toast.success(t('photoChangee'))
  }
  const enregistrer = async () => {
    const e = { nom: nom.trim() ? undefined : t('erreurs.nom'), telephone: numeroValide(telephone) ? undefined : t('erreurs.telephone'), email: EMAIL.test(email.trim()) ? undefined : t('erreurs.email') }
    setErreurs(e)
    if (e.nom || e.telephone || e.email) return void toast.error(tp('profil.erreurs.corriger'))
    if (chiffresDuNumero(telephone) !== chiffresDuNumero(account.telephone)) {
      if (comptes.some((c) => c.id !== account.id && chiffresDuNumero(c.telephone) === chiffresDuNumero(telephone))) return void setErreurs({ telephone: t('erreurs.telephonePris') })
      return void setAConfirmer(true)
    }
    await sauver()
  }
  const sauver = async (telephoneVerifie?: boolean) => {
    setEnCours(true)
    try {
      await data.update('comptes', account.id, { name: nom.trim(), telephone: numeroPropre(telephone), identifiant: email.trim(), whatsapp, ...(telephoneVerifie ? { telephoneVerifie } : {}) })
      setSaisie({})
      toast.success(tp('commun.enregistre'))
    } finally {
      setEnCours(false)
    }
  }
  return (
    <>
      <CartePro titre={t('titre')} description={t('description')}>
        <div className="flex flex-wrap items-center gap-3.5 border-y border-border py-3">
          <Avatar className="size-[72px]">
            <AvatarImage src={account.avatar || undefined} alt={t('photoAlt', { nom: account.name })} className="object-cover" />
            <AvatarFallback>
              <ImageParDefaut genre={organisation.genre === 'consultant' ? 'personne' : organisation.genre} civilite={account.civilite} />
            </AvatarFallback>
          </Avatar>
          <span className="flex flex-col gap-1.5">
            <Button asChild variant="secondary" size="sm" className="h-[34px] cursor-pointer self-start px-3.5 focus-within:outline-2 focus-within:outline-ring">
              <label>
                {t('changerPhoto')}
                <EntreeFichier accept="image/png,image/jpeg" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void changerPhoto(f) }} />
              </label>
            </Button>
            <span className="text-xs font-medium text-muted-foreground">{t('photoFormat')}</span>
          </span>
        </div>
        <div className="grid gap-3.5 lg:grid-cols-2">
          <Champ id={`${id}-nom`} label={t('nom')} erreur={erreurs.nom}>
            <Input id={`${id}-nom`} value={nom} readOnly={consultant} className={consultant ? 'bg-muted' : undefined} onChange={(e) => setSaisie((s) => ({ ...s, nom: e.target.value }))} aria-invalid={!!erreurs.nom || undefined} />
          </Champ>
          <Champ id={`${id}-tel`} label={t('telephone')} erreur={erreurs.telephone}>
            <ChampTelephone taille="md" id={`${id}-tel`} value={telephone} onChange={(e) => setSaisie((s) => ({ ...s, telephone: e.target.value }))} aria-invalid={!!erreurs.telephone || undefined} />
            <CaseACocher label={tc('formulaire.whatsapp')} checked={whatsapp} onCheckedChange={(v) => setSaisie((s) => ({ ...s, whatsapp: v === true }))} className="mt-1 text-meta" />
          </Champ>
          <Champ id={`${id}-email`} label={t('email')} erreur={erreurs.email}>
            <Input id={`${id}-email`} type="email" value={email} onChange={(e) => setSaisie((s) => ({ ...s, email: e.target.value }))} aria-invalid={!!erreurs.email || undefined} />
          </Champ>
          {!consultant && (
            <Champ id={`${id}-role`} label={t('role')}>
              <Input id={`${id}-role`} value={tp('roles.admin.nom')} readOnly className="bg-muted" />
            </Champ>
          )}
        </div>
      </CartePro>
      <CartePro titre={t('securite')}>
        <div>
          <LigneReglage titre={t('motDePasse')} aide={t('motDePasseAide')}>
            <Button asChild variant="secondary" size="sm" className="h-[34px] px-3.5">
              <Lien to={organisation.parametres('securite')}>{tp('commun.modifier')}</Lien>
            </Button>
          </LigneReglage>
        </div>
      </CartePro>
      <ConfirmerNumero
        telephone={aConfirmer ? formaterNumero(telephone) : undefined}
        onFermer={() => setAConfirmer(false)}
        onVerifie={async () => {
          await sauver(true)
          setAConfirmer(false)
        }}
      />
      <PiedFormulaire modifie={modifie}>
        <Button variant="outline" disabled={!modifie} onClick={() => (setSaisie({}), setErreurs({}), toast(tp('commun.annule')))}>
          {tp('commun.annuler')}
        </Button>
        <Button loading={enCours} disabled={!modifie} onClick={() => void enregistrer()}>
          {tp('commun.enregistrerModifications')}
        </Button>
      </PiedFormulaire>
    </>
  )
}
