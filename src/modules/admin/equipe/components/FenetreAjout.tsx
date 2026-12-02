import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { data } from '@/modules/admin/donnees'
import { ajouterAuJournal } from '@/modules/admin/journal'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/shadcn/dialog'
import { Input } from '@/shared/shadcn/input'
import { Label } from '@/shared/shadcn/label'
import type { Administrateur } from '@/modules/admin/types'
import { normaliserIdentifiant, nouveauSel, protegerMotDePasse } from '@/shared/utils/motDePasse'
import { numeroValide, formaterNumero } from '@/shared/utils/telephone'
import { ChampTelephone } from '@/shared/blocs/Formulaire'
import { Conseil } from './Conseil'

/** Messages : clés de traduction (namespace equipe). */
const schema = z.object({
  nom: z.string().trim().min(3, 'ajout.erreurs.nom'),
  email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'ajout.erreurs.email'),
  telephone: z.string().refine(numeroValide, 'ajout.erreurs.telephone'),
})
type Valeurs = z.infer<typeof schema>
type CleErreur = 'ajout.erreurs.nom' | 'ajout.erreurs.email' | 'ajout.erreurs.telephone' | 'ajout.erreurs.emailPris'

/**
 * 12.2 Fenêtre « Ajouter un administrateur » : nom, e-mail, téléphone, rôle
 * Administrateur. Enregistre le membre (« Invitation envoyée ») et une ligne
 * au journal.
 */
export function FenetreAjout({ ouverte, onOpenChange, membres, auteur }: { ouverte: boolean; onOpenChange: (o: boolean) => void; membres: Administrateur[]; auteur: string }) {
  const { t, i18n } = useTranslation('admin-equipe')
  const [envoi, setEnvoi] = useState(false)
  const { register, handleSubmit, formState, setError, reset } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: { nom: '', email: '', telephone: '' } })
  const erreur = (champ: keyof Valeurs) => {
    const m = formState.errors[champ]?.message
    return m ? (
      <span id={`ajout-${champ}-erreur`} className="text-meta font-semibold text-destructive">
        {t(m as CleErreur)}
      </span>
    ) : null
  }

  const fermer = (o: boolean) => {
    if (!o) reset()
    onOpenChange(o)
  }

  const envoyer = handleSubmit(async (v) => {
    const email = normaliserIdentifiant(v.email)
    if (membres.some((m) => normaliserIdentifiant(m.email) === email)) {
      setError('email', { message: 'ajout.erreurs.emailPris' })
      return
    }
    setEnvoi(true)
    try {
      // Le membre choisira son mot de passe en suivant le lien : en attendant, un mot de passe impossible à deviner.
      await data.create('administrateurs', { nom: v.nom, role: 'admin', email, telephone: formaterNumero(v.telephone), statut: 'Invitation envoyée', derniereConnexion: '—', motDePasse: await protegerMotDePasse(nouveauSel()) }, 'm')
      const fr = i18n.getFixedT('fr', 'admin-equipe')
      await ajouterAuJournal({ qui: auteur, action: fr('journal.action'), objet: fr('journal.invite', { nom: v.nom }), ton: 'amber' })
      toast.success(t('ajout.succes', { nom: v.nom }))
      fermer(false)
    } catch (e) {
      console.error(e)
      toast.error(t('erreur'))
    } finally {
      setEnvoi(false)
    }
  })

  return (
    <Dialog open={ouverte} onOpenChange={fermer}>
      <DialogContent className="gap-3.5 p-5 sm:max-w-[560px]">
        <DialogTitle className="pr-10 text-xl font-extrabold">{t('ajout.titre')}</DialogTitle>
        <DialogDescription className="sr-only">{t('ajout.description')}</DialogDescription>
        <form onSubmit={envoyer} noValidate className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ajout-nom">
              {t('ajout.nom')} <span className="text-destructive">*</span>
            </Label>
            <Input id="ajout-nom" placeholder={t('ajout.nomExemple')} autoComplete="name" aria-invalid={!!formState.errors.nom} aria-describedby={formState.errors.nom ? 'ajout-nom-erreur' : undefined} {...register('nom')} />
            {erreur('nom')}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ajout-email">
              {t('ajout.email')} <span className="text-destructive">*</span>
            </Label>
            <Input id="ajout-email" type="email" placeholder={t('ajout.emailExemple')} autoComplete="email" aria-invalid={!!formState.errors.email} aria-describedby={formState.errors.email ? 'ajout-email-erreur' : undefined} {...register('email')} />
            {erreur('email')}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ajout-telephone">
              {t('ajout.telephone')} <span className="text-destructive">*</span>
            </Label>
            <ChampTelephone taille="md" autoComplete="tel-national" id="ajout-telephone" placeholder={t('ajout.telephoneExemple')} aria-invalid={!!formState.errors.telephone} aria-describedby={formState.errors.telephone ? 'ajout-telephone-erreur' : undefined} {...register('telephone')} />
            {erreur('telephone')}
          </div>
          <Conseil titre={t('ajout.conseil.titre')}>{t('ajout.conseil.texte')}</Conseil>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <Button type="button" variant="outline" onClick={() => fermer(false)}>
              {t('ajout.annuler')}
            </Button>
            <Button type="submit" loading={envoi}>
              {t('ajout.envoyer')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
