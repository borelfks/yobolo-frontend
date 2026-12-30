import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleAlert, CircleCheck, Clock, ChevronDown, FileCheck2, Lightbulb, Mail, MapPin, MessageSquare, Pencil, ReceiptText, Sparkles, Target, Video } from 'lucide-react'
import { etapesCandidature, prochaineAction, derniereMiseAJour } from '@/modules/emploi/candidat/candidatCandidatures'
import { piecesDe, piecesObligatoiresJointes, profilDossierComplet } from '@/modules/emploi/candidat/candidatProfil'
import { StatutProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { usePreferencesNotifications } from '@/modules/compte/mon-espace/hooks/usePreferencesNotifications'
import type { OffreResumee } from '@/data/hooks'
import { BadgeCandidature } from '@/shared/blocs/BadgesEmploi'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Carte, LogoEcole } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Progress } from '@/shared/shadcn/progress'
import { Switch } from '@/shared/shadcn/switch'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import type { BrouillonCandidature, Candidature, Compte, Entretien, ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { correspondance, estApprentissage, ICONE_CONTRAT } from '@/shared/utils/emploi'
import type { EtatCandidature } from '@/shared/utils/entretiens'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Les blocs de « Mes candidatures » (image du client, 2026-12-30) : l'en-tête
 * avec la carte du candidat, une candidature en carte (étapes en ligne,
 * dernière mise à jour, prochaine action), et la colonne de droite (conseils,
 * préparation, notifications, bureau privé). Tout est calculé.
 */

/** Le haut de la page : le titre et sa phrase ; à droite, la carte du candidat (photo, nom, lieu, état du profil, « Modifier mon profil »). */
export function EnTeteCandidatures({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidatures' })
  const photo = profil?.photo || compte.avatar
  const lieu = [profil?.ville ?? compte.ville, profil?.pays].filter(Boolean).join(', ')
  return (
    <div className="flex flex-col gap-3 px-4 pt-2 lg:flex-row lg:items-center lg:justify-between lg:px-0 lg:pt-0">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-titre-sm font-extrabold tracking-[-0.02em] text-foreground lg:text-titre">{t('titre')}</h1>
        <p className="text-sm text-foreground-soft">{t('texte')}</p>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 max-lg:hidden">
        {photo ? <img src={photo} alt="" className="size-14 shrink-0 rounded-md object-cover" /> : <LogoEcole nom={compte.name} genre="personne" civilite={compte.civilite} className="size-14 shrink-0 rounded-md" />}
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="text-sm text-foreground">{compte.name}</b>
          <span className="text-meta text-foreground-soft">{t('candidatYibolo')}</span>
          {lieu && (
            <span className="inline-flex items-center gap-1 text-meta text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              {lieu}
            </span>
          )}
        </span>
        <span className="flex flex-col items-stretch gap-1.5 border-l border-border pl-3">
          <StatutProfil statut={profil?.statut} />
          <Button asChild variant="outline" size="sm">
            <Lien to={profil ? ROUTES.profilPro('modifier') : ROUTES.profilPro()}>
              <Pencil aria-hidden />
              {profil ? t('modifierProfil') : t('preparerProfil')}
            </Lien>
          </Button>
        </span>
      </div>
    </div>
  )
}

/**
 * Les étapes d'une candidature en ligne (envoyée, dossier consulté,
 * présélection / entretien, décision) : faite en vert avec sa date, en cours
 * en bleu, à venir en gris ; les mêmes que le suivi (`etapesCandidature`).
 */
export function EtapesEnLigne({ c, entretien }: { c: Candidature; entretien?: Entretien }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature.etapes' })
  const etapes = etapesCandidature(c, entretien)
  const enCours = etapes.findIndex((e) => !e.faite)
  const decide = c.statut === 'recrutee' || c.statut === 'refusee'
  return (
    <ol className="grid grid-cols-4" aria-label={t('aria')}>
      {etapes.map((e, i) => {
        // Rien n'est « en cours » une fois la décision prise ou la candidature retirée.
        const courante = i === enCours && !decide && c.statut !== 'retiree'
        return (
          <li key={e.cle} className="relative flex min-w-0 flex-col items-center gap-1 text-center">
            {i > 0 && <span aria-hidden className={cn('absolute top-[11px] right-1/2 h-0.5 w-full', e.faite || courante ? 'bg-success' : 'bg-border')} />}
            {e.faite ? (
              <CircleCheck className="relative size-6 shrink-0 fill-success text-white" aria-hidden />
            ) : (
              <span aria-hidden className={cn('relative grid size-6 shrink-0 place-items-center rounded-full border-2 bg-card', courante ? 'border-primary' : 'border-border')}>
                {courante && <span className="size-2.5 rounded-full bg-primary" />}
              </span>
            )}
            <span className="text-legende leading-tight font-bold [overflow-wrap:anywhere] text-foreground sm:text-xs">
              {e.cle === 'decision' && decide ? (c.statut === 'recrutee' ? t('decision.recrutee') : t('decision.refusee')) : t(`${e.cle}.titre`)}
            </span>
            <span className={cn('text-legende leading-tight max-sm:sr-only', courante ? 'font-semibold text-primary' : 'text-muted-foreground')}>
              {e.faite ? (e.date ? formaterDate(e.date, 'jourMois') : '') : courante ? t('enCours') : decide || c.statut === 'retiree' ? '' : t('aVenir')}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Le badge d'état d'une candidature, comme son suivi : « En cours d’examen » une fois le dossier ouvert. */
function EtatCarte({ c, etat }: { c: Candidature; etat: EtatCandidature }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  return etat === 'nouvelle' && c.vueLe ? <Badge variant="amber">{t('enExamen')}</Badge> : <BadgeCandidature etat={etat} candidat />
}

/** L'offre d'une carte : le logo et l'entreprise, le poste, le type d'offre et le lieu. */
function OffreDeLaCarte({ o, badge, children }: { o: OffreResumee; badge: ReactNode; children?: ReactNode }) {
  const { contrat } = useLibellesEmploi()
  const Icone = ICONE_CONTRAT[o.contrat]
  return (
    <div className="flex min-w-0 flex-1 gap-3">
      <span className="flex w-16 shrink-0 flex-col items-center gap-1 text-center sm:w-20">
        <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 rounded-md text-xl sm:size-16" />
        <span className="line-clamp-2 text-legende font-bold [overflow-wrap:anywhere] text-foreground max-sm:hidden">{o.entreprise.nom}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-start justify-between gap-2">
          <Lien to={ROUTES.offre(o.id)} className="min-w-0 text-ui font-extrabold [overflow-wrap:anywhere] text-foreground no-underline hover:underline">
            {o.titre}
          </Lien>
          {badge}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground">
          <span className="sm:hidden">{o.entreprise.nom}</span>
          <span className="inline-flex items-center gap-1">
            <Icone className="size-3.5 shrink-0" aria-hidden />
            {contrat(o)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            {[o.ville, o.pays].filter(Boolean).join(', ')}
          </span>
        </span>
        {children}
      </span>
    </div>
  )
}

/** La colonne de droite d'une carte : la dernière mise à jour, la prochaine action et le bouton. */
function SuiteDeLaCarte({ maj, action, children }: { maj: string; action: string; children: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidatures' })
  return (
    <div className="flex flex-col gap-2 border-border text-meta max-lg:border-t max-lg:pt-3 lg:w-52 lg:shrink-0 lg:border-l lg:pl-4">
      <span className="flex items-start gap-1.5">
        <Clock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span>
          <b className="text-foreground">{t('maj')}</b> <span className="text-foreground-soft">{formaterDate(maj, 'dateHeure')}</span>
        </span>
      </span>
      <span className="flex items-start gap-1.5">
        <Target className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span>
          <b className="text-foreground">{t('prochaine')}</b> <span className="text-foreground-soft">{action}</span>
        </span>
      </span>
      <span className="flex flex-col gap-1.5 *:w-full">{children}</span>
    </div>
  )
}

/** Une candidature envoyée, en carte : l'offre et son état, les étapes en ligne ; la dernière mise à jour, la prochaine action, « Voir les détails ». */
export function CarteCandidatureSuivie({ c, o, etat, entretien }: { c: Candidature; o: OffreResumee; etat: EtatCandidature; entretien?: Entretien }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidatures' })
  const action = prochaineAction(c, etat)
  return (
    <Carte as="div" className="gap-3 p-4 lg:flex-row lg:items-stretch lg:gap-4">
      <OffreDeLaCarte o={o} badge={<EtatCarte c={c} etat={etat} />}>
        <div className="pt-1.5">
          <EtapesEnLigne c={c} entretien={entretien} />
        </div>
        {/* Un apprentissage payant : rien n'est payé au dépôt (« Modalités de paiement »). */}
        {estApprentissage(o) && o.financement === 'payant' && (
          <span className="flex items-start gap-1.5 rounded-md bg-warning-soft px-2.5 py-2 text-meta text-foreground">
            <ReceiptText className="mt-0.5 size-3.5 shrink-0 text-warning-strong" aria-hidden />
            <span>
              <b>{t('paiement.titre')}</b> {t('paiement.texte')}{' '}
              <Lien to={ROUTES.offre(o.id, 'modalites')} className="font-bold">
                {t('paiement.lien')}
              </Lien>
            </span>
          </span>
        )}
      </OffreDeLaCarte>
      <SuiteDeLaCarte maj={derniereMiseAJour(c, entretien)} action={t(`actions.${action.cle}`, { date: entretien ? formaterDate(entretien.quand, 'dateHeure') : '' })}>
        {action.cle === 'confirmer' && entretien && (
          <Button asChild size="sm">
            <Lien to={ROUTES.entretienCandidature(entretien.id)}>{t('confirmerEntretien')}</Lien>
          </Button>
        )}
        <Button asChild variant={action.cle === 'confirmer' ? 'outline' : 'secondary'} size="sm">
          <Lien to={ROUTES.candidature(c.id)}>{t('details')}</Lien>
        </Button>
      </SuiteDeLaCarte>
    </Carte>
  )
}

/** Une candidature commencée et pas encore envoyée (« Enregistrer et terminer plus tard ») : « Brouillon », le rappel, « Reprendre ma candidature ». */
export function CarteBrouillon({ b, o, aujourdhui }: { b: BrouillonCandidature; o: OffreResumee; aujourdhui: string }) {
  const { t } = useTranslation('candidat')
  const rappel = b.rappel && (b.rappel <= aujourdhui ? t('candidatures.brouillon.rappelArrive') : t('candidatures.brouillon.rappel', { date: formaterDate(b.rappel, 'moyenne') }))
  return (
    <Carte as="div" className="gap-3 p-4 lg:flex-row lg:items-stretch lg:gap-4">
      <OffreDeLaCarte o={o} badge={<Badge variant="green">{t('apprentissage.brouillon.badge')}</Badge>}>
        {rappel && <span className="text-meta font-semibold text-primary">{rappel}</span>}
      </OffreDeLaCarte>
      <SuiteDeLaCarte maj={b.le} action={t('candidatures.actions.brouillon')}>
        <Button asChild size="sm">
          <Lien to={ROUTES.postuler(o.id)}>{t('apprentissage.brouillon.reprendre')}</Lien>
        </Button>
      </SuiteDeLaCarte>
    </Carte>
  )
}

/** Sur téléphone, un bloc plié sous son titre (« Candidatures par statut (5) ») ; sur ordinateur, toujours ouvert. */
export function PliableMobile({ titre, children }: { titre: string; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className="flex min-w-0 flex-col">
      <button type="button" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)} className="flex min-h-12 w-full items-center gap-2 border-y border-border bg-card px-4 text-left text-ui font-bold text-foreground sm:hidden">
        <span className="min-w-0 flex-1">{titre}</span>
        <ChevronDown className={cn('size-5 shrink-0 text-foreground-soft transition-transform motion-reduce:transition-none', ouvert && 'rotate-180')} aria-hidden />
      </button>
      <div className={cn('flex-1 *:h-full', !ouvert && 'max-sm:hidden')}>{children}</div>
    </div>
  )
}

/**
 * La colonne de droite : « Conseils carrière YIBOLO » (calculés à partir de la
 * candidature la plus récente et du profil : compétences demandées trouvées,
 * compétence manquante ; pas d'IA), « Préparation de mes candidatures »,
 * « Notifications » (SMS, e-mail des candidatures) et « Mon bureau privé ».
 */
export function ColonneCandidatures({ profil, derniere }: { profil?: ProfilPro; derniere?: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidatures.colonne' })
  const { aUnEmail, preference, changer } = usePreferencesNotifications()
  const corr = derniere && profil ? correspondance(derniere, profil) : undefined
  const manquante = corr?.competences.manquantes[0]
  // La préparation : profil validé, CV YIBOLO (le profil rempli), pièces justificatives, attestations (facultatives).
  const points = [
    { cle: 'valide' as const, fait: profil?.statut === 'Validé' },
    { cle: 'cv' as const, fait: profilDossierComplet(profil) },
    { cle: 'pieces' as const, fait: piecesObligatoiresJointes(profil) },
    { cle: 'certificats' as const, fait: piecesDe(profil, 'certificat').length > 0, facultatif: true },
  ]
  const pret = points.filter((p) => !p.facultatif).every((p) => p.fait)
  const pourcentage = Math.round((points.filter((p) => p.fait).length / points.length) * 100)
  const pref = preference('candidature')
  return (
    <aside aria-label={t('aria')} className="flex flex-col gap-2 lg:gap-3">
      <CartePro titre={<TitreIcone icone={Sparkles}>{t('conseils.titre')}</TitreIcone>}>
        {corr && derniere ? (
          <ul className="flex flex-col gap-2.5 text-meta text-foreground-soft">
            <li className="text-foreground">{t('conseils.analyse', { poste: derniere.titre })}</li>
            {corr.competences.total > 0 && (
              <LigneConseil icone={Target}>
                <b className="text-foreground">{t('conseils.adequation')}</b> {t('conseils.adequationTexte', { pct: num(Math.round((corr.competences.trouvees / corr.competences.total) * 100)), trouvees: corr.competences.trouvees, total: corr.competences.total })}
              </LigneConseil>
            )}
            {manquante && (
              <LigneConseil icone={CircleAlert}>
                <b className="text-foreground">{t('conseils.manquante')}</b> {manquante}
              </LigneConseil>
            )}
            {manquante && (
              <LigneConseil icone={Lightbulb}>
                <b className="text-foreground">{t('conseils.recommandation')}</b> {t('conseils.recommandationTexte', { competence: manquante })}{' '}
                <Lien to={`${ROUTES.consultation}?vue=formations`} className="font-bold">
                  {t('conseils.formations')}
                </Lien>
              </LigneConseil>
            )}
            <LigneConseil icone={MessageSquare}>
              <b className="text-foreground">{t('conseils.noter')}</b> {t('conseils.noterTexte')}
            </LigneConseil>
          </ul>
        ) : (
          <p className="text-meta text-foreground-soft">{profil ? t('conseils.vide') : t('conseils.sansProfil')}</p>
        )}
      </CartePro>
      <CartePro titre={<TitreIcone icone={FileCheck2}>{t('preparation.titre')}</TitreIcone>}>
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between gap-2 text-sm font-bold text-foreground">
            {pret ? t('preparation.pret') : t('preparation.aCompleter')}
            <span className="text-primary">{num(pourcentage)} %</span>
          </span>
          <Progress value={pourcentage} aria-label={t('preparation.titre')} />
        </div>
        <ul className="flex flex-col gap-1.5 text-meta">
          {points.map((p) => (
            <li key={p.cle} className="flex items-center gap-2">
              {p.fait ? <CircleCheck className="size-4 shrink-0 fill-success text-white" aria-hidden /> : <span aria-hidden className="size-4 shrink-0 rounded-full border-2 border-border" />}
              <span className={p.fait ? 'text-foreground' : 'text-muted-foreground'}>
                {t(`preparation.points.${p.cle}`)} {p.facultatif && <i className="text-muted-foreground">{t('preparation.facultatif')}</i>}
              </span>
            </li>
          ))}
        </ul>
        <Lien to={ROUTES.profilPro()} className="text-meta font-bold">
          {t('preparation.lien')}
        </Lien>
      </CartePro>
      <CartePro
        titre={<TitreIcone icone={Mail}>{t('notifications.titre')}</TitreIcone>}
        action={
          <Lien to={ROUTES.parametres('preferences')} className="text-meta font-bold">
            {t('notifications.modifier')}
          </Lien>
        }
      >
        <p className="text-meta text-foreground-soft">{t('notifications.texte')}</p>
        <label className="flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
          {t('notifications.email')}
          <Switch checked={pref.email && aUnEmail} disabled={!aUnEmail} onCheckedChange={(v) => void changer('candidature', 'email', v)} />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
          {t('notifications.sms')}
          <Switch checked={pref.sms} onCheckedChange={(v) => void changer('candidature', 'sms', v)} />
        </label>
      </CartePro>
      <CartePro titre={<TitreIcone icone={Video}>{t('bureau.titre')}</TitreIcone>}>
        <p className="text-meta text-foreground-soft">{t('bureau.texte')}</p>
        <Button asChild size="sm" className="self-start">
          <Lien to={ROUTES.bureauPrive}>{t('bureau.bouton')}</Lien>
        </Button>
      </CartePro>
    </aside>
  )
}

/** Un titre de carte avec son icône bleue. */
function TitreIcone({ icone: Icone, children }: { icone: typeof Sparkles; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <Icone className="size-5 shrink-0 text-primary" aria-hidden />
      {children}
    </span>
  )
}

/** Une ligne des conseils, avec son icône. */
function LigneConseil({ icone: Icone, children }: { icone: typeof Sparkles; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <Icone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  )
}
