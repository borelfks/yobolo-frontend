import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/modules/admin/donnees'
import { CadreConnexion } from '@/shared/blocs/CadreConnexion'
import { CaseACocher, Champ, ChampMotDePasse, ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { MarqueYibolo } from '@/shared/blocs/Marque'
import { Button } from '@/shared/shadcn/button'
import { normaliserIdentifiant, verifierMotDePasse } from '@/shared/utils/motDePasse'
import { ouvrirSession } from '../session'

const schema = z.object({
  identifiant: z.string().trim().min(1, 'identifiant'),
  motDePasse: z.string().min(1, 'motDePasse'),
  seSouvenir: z.boolean(),
})
type Valeurs = z.infer<typeof schema>

/**
 * La connexion de l'administrateur (planche « Connexion » du canevas) :
 * assemble le cadre partagé et les champs du formulaire. Identifiant
 * (e-mail ou téléphone) et mot de passe vérifiés dans `administrateurs`.
 */
export function Connexion() {
  const { t } = useTranslation('admin-auth', { keyPrefix: 'connexion' })
  const { t: tCadre } = useTranslation('admin-cadre')
  const navigate = useNavigate()
  const { retour } = useSearch({ strict: false })
  const [refus, setRefus] = useState(false)
  const { register, handleSubmit, formState, setValue, watch } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { identifiant: '', motDePasse: '', seSouvenir: true },
  })
  const { errors, isSubmitting } = formState

  const envoyer = async ({ identifiant, motDePasse, seSouvenir }: Valeurs) => {
    setRefus(false)
    const cherche = normaliserIdentifiant(identifiant)
    const administrateurs = await data.list('administrateurs')
    const compte = administrateurs.find((a) => a.email.toLowerCase() === cherche || normaliserIdentifiant(a.telephone) === cherche)
    if (!compte || compte.statut !== 'Actif' || !(await verifierMotDePasse(compte.motDePasse, motDePasse))) {
      setRefus(true)
      return
    }
    ouvrirSession(compte.id, seSouvenir)
    toast.success(t('bienvenue', { prenom: compte.nom.split(' ')[0] }))
    void navigate({ href: retour && retour.startsWith('/admin') && !retour.startsWith('/admin/connexion') ? retour : '/admin' })
  }

  return (
    <CadreConnexion
      logo={<MarqueYibolo devise={tCadre('marque.devise')} />}
      photo="/images/connexion.jpg"
      titre={t('photo.titre')}
      points={t('photo.points', { returnObjects: true }) as string[]}
    >
      <h1 className="text-titre-lg leading-tight font-extrabold tracking-[-0.02em] lg:text-4xl">{t('titre')}</h1>
      <p className="mt-2 text-ui leading-relaxed text-muted-foreground">{t('intro')}</p>
      <form onSubmit={handleSubmit(envoyer)} noValidate className="mt-7 flex flex-col gap-[18px]">
        <Champ id="identifiant" label={t('identifiant')} erreur={errors.identifiant ? t('erreurs.identifiant') : undefined}>
          <ChampTexte id="identifiant" autoComplete="username" placeholder={t('identifiantExemple')} aria-invalid={Boolean(errors.identifiant) || refus} {...register('identifiant')} />
        </Champ>
        <Champ id="motDePasse" label={t('motDePasse')} erreur={errors.motDePasse ? t('erreurs.motDePasse') : undefined}>
          <ChampMotDePasse id="motDePasse" autoComplete="current-password" aria-invalid={Boolean(errors.motDePasse) || refus} {...register('motDePasse')} />
        </Champ>
        <CaseACocher label={t('seSouvenir')} checked={watch('seSouvenir')} onCheckedChange={(v) => setValue('seSouvenir', v === true)} />
        {refus && <Encadre ton="erreur">{t('erreur')}</Encadre>}
        <Button type="submit" size="lg" className="h-[50px]" loading={isSubmitting}>
          {t('valider')}
        </Button>
      </form>
    </CadreConnexion>
  )
}
