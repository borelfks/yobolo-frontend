import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { AuthShell } from '@/app/layouts/AuthLayout'
import { data } from '@/data'
import { useComptes } from '@/data/hooks'
import { TitreAuth } from '@/modules/compte/auth/components/TitreAuth'
import { VerificationCode } from '@/modules/compte/auth/components/VerificationCode'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CaseACocher, Champ, ChampMotDePasse, ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { normaliserIdentifiant, verifierMotDePasse } from '@/shared/utils/motDePasse'
import { ROUTES, accueilDuCompte } from '@/shared/utils/routes'
import { horodatage } from '@/shared/utils/dates'
import type { Compte } from '@/shared/types'
import { decrireAppareil } from '@/shared/utils/appareil'
import { estEspace, estSuspendu, organisationDe } from '@/modules/compte/auth/espaces'

/** Le type d'un compte, dans le choix des comptes qui partagent un identifiant. */
const typeDuCompteConnecte = (c: Compte) => (c.role === 'utilisateur' ? 'personne' : c.role === 'administrateur' ? 'equipe' : c.role === 'consultant' ? 'consultant' : c.role === 'entreprise' ? 'entreprise' : 'ecole')

/** L'instant présent, en texte ISO (appelé hors du rendu). */
const maintenant = () => new Date().toISOString()

/**
 * La double authentification est activée : dans Paramètres › Sécurité de l'espace
 * (école, entreprise, consultant ; ou celui où une personne invitée était entrée),
 * dans ceux d'une personne, ou par le membre de l'équipe YIBOLO (administration › Paramètres › Sécurité).
 * Un code est alors demandé à la connexion.
 */
async function deuxFacteursActive(compte: Compte, comptes: Compte[]) {
  if (compte.equipe) return compte.equipe.doubleAuthentification === true
  // Les réglages de l'espace où l'on entre (celui où une personne invitée était entrée, sinon le compte lui-même) :
  // école, entreprise, consultant (sa fiche), ou le compte d'une personne (2026-12-28 ; avant, seule l'école était lue).
  const cible = comptes.find((c) => c.id === compte.espaceActif) ?? compte
  const id = cible.ecoleId ?? cible.entrepriseId ?? (cible.role === 'consultant' ? (cible.consultantId ?? cible.id) : cible.role === 'utilisateur' ? cible.id : undefined)
  if (!id) return false
  const reglages = (await data.list('parametres')).find((p) => p.id === id)?.valeurs ?? {}
  return reglages['securite.deuxFacteurs'] === true
}

/** Connexion (planches « Connexion — 1. Normale » et « 2. Identifiant ou mot de passe incorrect »). */
export function Connexion() {
  const { t } = useTranslation('auth')
  const { signIn } = useSession()
  const navigate = useNavigate()
  const comptes = useComptes()
  // La page demandée avant la connexion (« ?retour=/ecoles/ipes ») : on y revient, si c'est bien une page du site.
  const [params] = useParametresRecherche()
  const retourDemande = () => {
    const retour = params.get('retour')
    return retour && retour.startsWith('/') && !retour.startsWith('//') && !retour.startsWith(ROUTES.signIn) ? retour : null
  }
  // Coché par défaut, comme sur le canevas.
  const [retenir, setRetenir] = useState(true)
  // Un code à saisir avant d'entrer : le numéro jamais confirmé à l'inscription (`confirmer`),
  // ou la double authentification de l'école (`deuxFacteurs`, Paramètres › Sécurité).
  const [code, setCode] = useState<{ compte: Compte; raison: 'confirmer' | 'deuxFacteurs' } | null>(null)
  // Plusieurs comptes avec le même identifiant et le même mot de passe (comptes créés avant le 2026-12-26 depuis « Créer un espace ») : on choisit lequel ouvrir.
  const [choix, setChoix] = useState<Compte[] | null>(null)
  // Construit dans le composant : les messages suivent la langue.
  const schema = useMemo(
    () =>
      z.object({
        identifiant: z.string().min(1, t('connexion.errors.identifier')),
        motDePasse: z.string().min(6, t('connexion.errors.password')),
      }),
    [t],
  )
  const { register, handleSubmit, formState, setError } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { identifiant: '', motDePasse: '' },
  })
  const erreurs = formState.errors
  const refuse = !!erreurs.root

  // Le compte (personne, école, entreprise, consultant ou membre de l'équipe) est cherché par e-mail ou par téléphone, puis le mot de passe est vérifié.
  const connect = async ({ identifiant, motDePasse }: { identifiant: string; motDePasse: string }) => {
    const cle = normaliserIdentifiant(identifiant)
    const candidats = comptes.filter((c) => normaliserIdentifiant(c.identifiant) === cle || normaliserIdentifiant(c.telephone) === cle)
    const bons: Compte[] = []
    // Un membre de l'équipe n'entre que s'il est actif (administration › Équipe) : ni invité, ni désactivé.
    for (const c of candidats) if (!(c.equipe && c.equipe.statut !== 'Actif') && (await verifierMotDePasse(c.motDePasse, motDePasse))) bons.push(c)
    if (bons.length === 0) {
      // Une tentative échouée sur un compte existant figure dans son activité de sécurité.
      if (candidats[0]) await data.create('activiteSecurite', { compteId: candidats[0].id, evenement: 'echec', le: maintenant(), appareil: decrireAppareil(), ok: false }, 'activite')
      setError('root', { message: t('connexion.errors.invalid') })
      return
    }
    if (bons.length > 1) return setChoix(bons)
    await continuer(bons[0]!)
  }

  /** Le compte trouvé : refusé s'il est suspendu, puis le code s'il en faut un, sinon il entre. */
  const continuer = async (compte: Compte) => {
    setChoix(null)
    // Suspendu par l'équipe YIBOLO (le compte, ou l'établissement, l'entreprise ou la fiche qu'il gère) : la connexion est refusée.
    if (estSuspendu(compte, await data.list('statutsComptes'))) {
      setError('root', { message: t('connexion.errors.suspendu') })
      return
    }
    if (compte.telephoneVerifie === false) {
      setCode({ compte, raison: 'confirmer' })
      return
    }
    if (await deuxFacteursActive(compte, comptes)) {
      setCode({ compte, raison: 'deuxFacteurs' })
      return
    }
    await ouvrir(compte)
  }

  /**
   * Le compte entre : sur son tableau de bord (école, entreprise, consultant), l'accueil (personne) ou
   * l'administration. Une organisation dont l'inscription s'est arrêtée avant les documents la reprend.
   */
  const ouvrir = async (compte: Compte) => {
    if (estEspace(compte) && !organisationDe(compte)) {
      toast.success(t('connexion.confirmer.reprise'))
      navigate({ href: ROUTES.signUp, state: { reprise: compte.id } })
      return
    }
    signIn(compte, retenir)
    // L'équipe YIBOLO : la dernière connexion s'affiche dans l'administration (Équipe).
    if (compte.equipe) await data.update('comptes', compte.id, { equipe: { ...compte.equipe, derniereConnexion: horodatage() } })
    await data.create('activiteSecurite', { compteId: compte.id, evenement: 'connexion', le: maintenant(), appareil: decrireAppareil(), ok: true }, 'activite')
    toast.success(t('connexion.welcome', { name: compte.prenom ?? compte.name }))
    // Une redirection (la page de connexion quitte l'historique). Sans page demandée : l'accueil, pour tous les comptes,
    // école, entreprise et consultant compris (demande du 2026-12-28) ; l'équipe YIBOLO : l'administration.
    navigate({ href: retourDemande() ?? accueilDuCompte(compte), replace: true })
  }

  const codeBon = async () => {
    if (!code) return
    if (code.raison === 'deuxFacteurs') return void (await ouvrir(code.compte))
    const confirme = await data.update('comptes', code.compte.id, { telephoneVerifie: true })
    if (confirme) await ouvrir(confirme)
  }

  if (choix)
    return (
      <AuthShell>
        <TitreAuth titre={t('connexion.choix.titre')} texte={t('connexion.choix.texte')} />
        <div className="mt-7 flex flex-col gap-3">
          {choix.map((c) => (
            <Button key={c.id} variant="outline" size="lg" className="h-auto min-h-[56px] w-full justify-start gap-3 py-2 text-left text-base" onClick={() => void continuer(c)}>
              <span className="flex min-w-0 flex-col">
                <b className="truncate">{c.name}</b>
                <span className="text-meta font-normal text-muted-foreground">{t(`connexion.choix.types.${typeDuCompteConnecte(c)}`)}</span>
              </span>
            </Button>
          ))}
          <Button variant="link-muted" className="self-center" onClick={() => setChoix(null)}>
            <ArrowLeft aria-hidden />
            {t('connexion.confirmer.retour')}
          </Button>
        </div>
      </AuthShell>
    )

  if (code)
    return (
      <AuthShell>
        <TitreAuth titre={t(`connexion.${code.raison}.titre`)} texte={t(`connexion.${code.raison}.texte`)} />
        <div className="mt-7 flex flex-col gap-4">
          <VerificationCode telephone={code.compte.telephone} libelleBouton={t(`connexion.${code.raison}.bouton`)} onVerifie={codeBon} />
          <Button variant="outline" size="lg" className="h-[50px] w-full text-base" onClick={() => setCode(null)}>
            <ArrowLeft aria-hidden />
            {t('connexion.confirmer.retour')}
          </Button>
        </div>
      </AuthShell>
    )

  return (
    <AuthShell>
      <TitreAuth titre={t('connexion.title')} texte={t('connexion.subtitle')} />
      <form onSubmit={handleSubmit(connect)} noValidate className="mt-7 flex flex-col gap-[18px]">
        <Champ id="identifiant" label={t('connexion.identifier')} erreur={erreurs.identifiant?.message}>
          <ChampTexte
            id="identifiant"
            autoComplete="username"
            placeholder={t('connexion.identifierPlaceholder')}
            aria-invalid={!!erreurs.identifiant || refuse || undefined}
            {...register('identifiant')}
          />
        </Champ>
        <Champ
          id="mot-de-passe"
          label={t('connexion.password')}
          erreur={erreurs.motDePasse?.message}
          action={
            <Button asChild variant="link">
              <Lien to={ROUTES.forgotPassword}>{t('connexion.forgot.link')}</Lien>
            </Button>
          }
        >
          <ChampMotDePasse id="mot-de-passe" autoComplete="current-password" aria-invalid={!!erreurs.motDePasse || refuse || undefined} {...register('motDePasse')} />
        </Champ>
        <CaseACocher label={t('connexion.remember')} checked={retenir} onCheckedChange={(v) => setRetenir(v === true)} />
        {erreurs.root && <Encadre ton="erreur">{erreurs.root.message}</Encadre>}
        <Button type="submit" size="lg" loading={formState.isSubmitting} className="h-[50px] w-full text-base">
          {t('connexion.submit')}
        </Button>
        <div className="flex items-center gap-3 text-meta text-muted-foreground">
          <span aria-hidden className="h-px flex-1 bg-border-strong" />
          {t('connexion.or')}
          <span aria-hidden className="h-px flex-1 bg-border-strong" />
        </div>
        <Button asChild variant="outline" size="lg" className="h-[50px] w-full text-base">
          <Lien to={ROUTES.signUp}>{t('connexion.signUp')}</Lien>
        </Button>
      </form>
      <Button asChild variant="link" className="mt-[22px] self-center">
        <Lien to={ROUTES.home}>{t('connexion.guest')}</Lien>
      </Button>
    </AuthShell>
  )
}
