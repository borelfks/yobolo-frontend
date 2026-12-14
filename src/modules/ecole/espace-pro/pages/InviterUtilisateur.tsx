import { useId, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import i18next from 'i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useOrganisation } from '@/modules/compte/auth/hooks/useSession'
import { chiffresDuNumero, numeroPropre, numeroValide } from '@/shared/utils/telephone'
import { data } from '@/data'
import { useComptes, useRoles, useUtilisateurs } from '@/data/hooks'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { notifier } from '@/shared/utils/notifications'
import { horodatage } from '@/shared/utils/dates'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Champ, ChampTelephone, Conseil, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Lien } from '@/shared/ui/Lien'
import { CartePro, EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { cleRole } from '@/modules/ecole/espace-pro/proRoles'

/**
 * 7.6 Inviter un utilisateur : la personne (nom, téléphone, e-mail facultatif) et son rôle. Elle doit
 * avoir un compte YIBOLO (décision du 2026-12-14) : l'invitation la rattache à ce compte, elle est prévenue,
 * et l'espace paraît dans « Mes espaces » ; « En attente » jusqu'à sa première entrée.
 */
export function InviterUtilisateur() {
  const { t } = useTranslation('pro', { keyPrefix: 'inviter' })
  const { t: tc } = useTranslation()
  const organisation = useOrganisation()
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={organisation.genre === 'entreprise' ? { label: tc('espacePro.filEntreprise'), to: organisation.racine } : undefined}
        miettes={[
          { label: t('miettes.parametres'), to: organisation.parametres() },
          { label: t('miettes.utilisateurs'), to: organisation.parametres('utilisateurs') },
          { label: t('titre') },
        ]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
      />
      <ChargementDonnees fallback={<SquelettePro cartes={2} entete={false} />}>
        <FormulaireInvitation />
      </ChargementDonnees>
    </div>
  )
}

function FormulaireInvitation() {
  const { t } = useTranslation('pro', { keyPrefix: 'inviter' })
  const { t: tp } = useTranslation('pro')
  const id = useId()
  const navigate = useNavigate()
  const organisation = useOrganisation()
  const roles = useRoles(organisation.genre)
  const comptes = useComptes()
  const invites = useUtilisateurs(organisation.id)
  const [role, setRole] = useState('Responsable pédagogique')
  const schema = useMemo(
    () =>
      z.object({
        nom: z.string().trim().min(2, t('erreurs.nom')),
        telephone: z.string().refine(numeroValide, t('erreurs.telephone')),
        email: z.union([z.literal(''), z.string().trim().email(t('erreurs.email'))]),
      }),
    [t],
  )
  const { register, handleSubmit, formState, watch, setError } = useForm({ resolver: zodResolver(schema), defaultValues: { nom: '', telephone: '', email: '' } })
  const { errors, isSubmitting } = formState
  // Une invitation commencée : quitter demande confirmation (« Quitter sans enregistrer ? »).
  const commencee = Object.values(watch()).some((v) => v.trim() !== '') || role !== 'Responsable pédagogique'
  const nomRole = (nom: string, defaut: string, champ: 'nom' | 'aide') => {
    const cle = cleRole(nom)
    return cle ? tp(`roles.${cle}.${champ}`) : defaut
  }
  const envoyer = handleSubmit(async (v) => {
    // La personne inscrite sur YIBOLO, retrouvée par son numéro (ou son e-mail).
    const personne = comptes.find(
      (c) => c.role === 'utilisateur' && (chiffresDuNumero(c.telephone) === chiffresDuNumero(v.telephone) || (!!v.email.trim() && normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(v.email))),
    )
    if (!personne) return setError('telephone', { message: t('erreurs.pasInscrit') })
    const espace = comptes.find((c) => c.id === organisation.compteId)
    if (personne.id === espace?.proprietaireId || invites.some((u) => u.compteId === personne.id)) return setError('telephone', { message: t('erreurs.dejaMembre', { nom: personne.name }) })
    // Invitation pas encore acceptée : « En attente », pas encore de connexion.
    await data.create('utilisateurs', { etablissementId: organisation.id, compteId: personne.id, nom: v.nom.trim(), role, telephone: numeroPropre(v.telephone), email: v.email.trim(), statut: 'En attente', connexion: '—', avatar: '' }, 'utilisateur')
    const fr = i18next.getFixedT('fr', 'pro', 'inviter.notification')
    const nom = espace?.name ?? ''
    await notifier(personne.id, { type: 'info', titre: fr('titre', { nom }), texte: fr('texte', { nom, role }), quand: horodatage(), vers: organisation.racine })
    toast.success(t('envoyee', { nom: v.nom.trim(), role: nomRole(role, role, 'nom') }))
    void navigate({ href: organisation.parametres('utilisateurs'), ignoreBlocker: true })
  })
  return (
    <form onSubmit={(e) => void envoyer(e)} noValidate className="flex flex-col gap-2">
      <CartePro titre={t('personne')}>
        <div className="grid gap-3.5 lg:grid-cols-2">
          <Champ id={`${id}-nom`} label={t('nom')} requis erreur={errors.nom?.message}>
            <Input id={`${id}-nom`} placeholder={t('nomExemple')} aria-invalid={!!errors.nom || undefined} {...register('nom')} />
          </Champ>
          <Champ id={`${id}-tel`} label={t('telephone')} requis erreur={errors.telephone?.message}>
            <ChampTelephone taille="md" id={`${id}-tel`} placeholder={t('telephoneExemple')} aria-invalid={!!errors.telephone || undefined} {...register('telephone')} />
          </Champ>
          <Champ id={`${id}-email`} label={t('email')} facultatif erreur={errors.email?.message}>
            <Input id={`${id}-email`} type="email" placeholder={t('emailExemple')} aria-invalid={!!errors.email || undefined} {...register('email')} />
          </Champ>
        </div>
      </CartePro>
      <CartePro titre={t('role')}>
        <RadioGroup value={role} onValueChange={setRole} aria-label={t('role')} className="gap-2">
          {roles.map((r) => (
            <RadioGroupCard key={r.id} value={r.nom} className="gap-3 px-3.5 py-3">
              <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-input group-data-[state=checked]:border-[6px] group-data-[state=checked]:border-primary" aria-hidden />
              <span className="flex flex-col gap-0.5">
                <b className="text-ui">{nomRole(r.nom, r.nom, 'nom')}</b>
                <span className="text-xs font-medium text-muted-foreground">{nomRole(r.nom, r.description, 'aide')}</span>
              </span>
            </RadioGroupCard>
          ))}
        </RadioGroup>
        <Conseil titre={t('bonASavoir')}>{t('bonASavoirTexte')}</Conseil>
      </CartePro>
      <PiedFormulaire modifie={commencee}>
        <Button asChild variant="outline">
          <Lien to={organisation.parametres('utilisateurs')}>{tp('commun.annuler')}</Lien>
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {t('envoyer')}
        </Button>
      </PiedFormulaire>
    </form>
  )
}
