import { useTranslation } from 'react-i18next'
import { CircleCheck, FileText, FileUp, Info, Lock, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react'
import { useProfilPro } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/** Les trois étapes du dossier, dans l'ordre de l'image. */
const ETAPES: { cle: 'profil' | 'justificatifs' | 'verifier'; icone: LucideIcon }[] = [
  { cle: 'profil', icone: UserRound },
  { cle: 'justificatifs', icone: FileUp },
  { cle: 'verifier', icone: ShieldCheck },
]
/** Ce qu'il faut réunir, dans l'ordre de l'image. */
const A_PREPARER = ['identite', 'formation', 'experiences', 'competences', 'pieces'] as const

/**
 * « Préparez votre profil candidat » (image du client, 2026-12-28), ouverte
 * depuis « Préparer mon profil » de l'Emploi : les trois étapes du dossier, ce
 * qu'il faut réunir, puis, pour un visiteur, « Créer mon compte et préparer mon
 * profil » et « Se connecter » ; pour une personne connectée, le bouton qui
 * mène où en est son dossier (le commencer, le voir, le corriger, son profil).
 */
export function PreparerProfil() {
  const { t } = useTranslation('candidat', { keyPrefix: 'preparer' })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-6 px-4 pt-4 pb-10">
      <Ariane className="px-0 pt-0" items={[{ label: t('ariane'), to: ROUTES.emploi }, { label: t('arianePage') }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-titre-lg font-extrabold tracking-[-0.02em] sm:text-titre-2xl">{t('titre')}</h1>
        <p className="text-base text-muted-foreground sm:text-intro">{t('texte')}</p>
      </header>
      <ol className="grid gap-3 sm:grid-cols-3">
        {ETAPES.map(({ cle, icone: Icone }, i) => (
          <li key={cle} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success-soft text-sm font-extrabold text-success">{i + 1}</span>
            <Icone className="size-6 shrink-0 text-primary" aria-hidden />
            <b className="text-base leading-snug text-foreground">{t(`etapes.${cle}`)}</b>
          </li>
        ))}
      </ol>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Carte className="gap-2">
          <TitreCarte className="text-xl font-extrabold">{t('aPreparer')}</TitreCarte>
          <ul>
            {A_PREPARER.map((cle) => (
              <li key={cle} className="flex items-start gap-3 border-t border-border py-3 first:border-t-0">
                <CircleCheck className="mt-0.5 size-5 shrink-0 fill-success text-white" aria-hidden />
                <span className="text-base text-foreground">{t(`informations.${cle}`)}</span>
              </li>
            ))}
          </ul>
        </Carte>
        <Carte className="gap-0 overflow-hidden p-0">
          <img src="/images/maquette/emploi-preparer-profil.jpg" alt="" className="h-52 w-full object-cover sm:h-60" />
          <div className="relative -mt-10 flex flex-col gap-3 px-4 pb-5">
            <Encadre ton="succes" icone={FileText} className="font-bold">
              {t('cv')}
            </Encadre>
            <p className="flex items-start gap-2.5 px-1 text-sm text-foreground">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              {t('verification')}
            </p>
          </div>
        </Carte>
      </div>
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={1} />
          </SkeletonZone>
        }
      >
        <Actions />
      </ChargementDonnees>
      <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
        <Lock className="size-4 shrink-0 text-success" aria-hidden />
        {t('controle')}
      </p>
    </div>
  )
}

/** Les boutons : selon qu'on est visiteur ou connecté, et où en est le dossier. */
function Actions() {
  const { t } = useTranslation('candidat', { keyPrefix: 'preparer' })
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  const principal = !account
    ? { vers: ROUTES.signUp, libelle: t('creerCompte') }
    : profil?.statut === 'En attente'
      ? { vers: ROUTES.dossierCandidat('soumis'), libelle: t('voirDossier') }
      : profil?.statut === 'Validé'
        ? { vers: ROUTES.profilPro(), libelle: t('voirProfil') }
        : profil?.statut === 'Refusé'
          ? { vers: ROUTES.dossierCandidat(), libelle: t('corriger') }
          : { vers: ROUTES.dossierCandidat(), libelle: t('commencer') }
  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
      <Button asChild size="lg">
        <Lien to={principal.vers}>{principal.libelle}</Lien>
      </Button>
      {!account && (
        <Button asChild size="lg" variant="outline">
          <Lien to={ROUTES.signInVers(ROUTES.dossierCandidat())}>{t('seConnecter')}</Lien>
        </Button>
      )}
      <Button asChild size="lg" variant="link">
        <Lien to={ROUTES.emploi}>{t('parcourir')}</Lien>
      </Button>
    </div>
  )
}
