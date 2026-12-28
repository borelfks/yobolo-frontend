import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, BadgeCheck, Bell, CalendarClock, CircleCheck, Clock, ExternalLink, Eye, FileText, Info, Layers, Lightbulb, Lock, MapPin, MessageSquare, Route, Send, ShieldCheck, Target, Trash2 } from 'lucide-react'
import { useCollection } from '@/data'
import { useCandidaturesCompte, useOffresResumees, type OffreResumee } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { retirerCandidature, lieuOffre } from '@/modules/emploi/candidat/candidatCandidature'
import { CarteTitre, DocumentsTransmis, EtapesCandidature, NotificationsCandidature, ResumeCandidature } from '@/modules/emploi/candidat/components/candidature/BlocsCandidature'
import { BadgeCandidature } from '@/shared/blocs/BadgesEmploi'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, LogoEcole } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Conversation } from '@/shared/blocs/Salle'
import { SkeletonList, SkeletonPageHeader, SkeletonZone } from '@/shared/blocs/Squelettes'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import type { Candidature, Compte } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { entretienDe } from '@/shared/utils/entretiens'
import { notifierEntreprise } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

const VUES = ['', 'envoyee', 'messages'] as const
type Vue = (typeof VUES)[number]

/**
 * Une candidature, vue par le candidat (document du client, pages 6 et 7,
 * 2026-12-28) : « Candidature envoyée » juste après l'envoi, « Suivi de ma
 * candidature » (les étapes, le dossier transmis, la dernière activité, les
 * notifications, contacter l'entreprise, retirer), et « Contacter
 * l'entreprise » (la conversation, gardée dans YIBOLO). Rien n'y est promis.
 */
export function SuiviCandidature() {
  const { id = '', tab = '' } = useParams({ strict: false })
  if (!(VUES as readonly string[]).includes(tab)) return <Navigate to={ROUTES.candidature(id)} replace />
  return (
    <CadreMonCompte page="candidatures">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonPageHeader />
            <SkeletonList rows={4} />
          </SkeletonZone>
        }
      >
        <Contenu id={id} vue={tab as Vue} />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

function Contenu({ id, vue }: { id: string; vue: Vue }) {
  const { account } = useSession()
  const c = useCandidaturesCompte(account?.id).find((x) => x.id === id)
  const o = useOffresResumees({ fermees: true }).find((x) => x.id === c?.offreId)
  if (!account || !c || !o) return <MessagePage type="404" />
  if (vue === 'envoyee') return <Envoyee c={c} offre={o} />
  if (vue === 'messages') return <Messages c={c} offre={o} compte={account} />
  return <Suivi c={c} offre={o} />
}

/** « Candidature envoyée ! » : la transmission, le dossier envoyé, les étapes à venir, que faire ensuite. */
function Envoyee({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const entretiens = useCollection('entretiens')
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <div className="flex flex-col items-center gap-2 px-4 pt-2 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success">
          <CircleCheck className="size-9" aria-hidden />
        </span>
        <h1 className="text-titre-lg font-extrabold tracking-[-0.02em] sm:text-titre-xl">{t('envoyee.titre')}</h1>
        <p className="text-base text-foreground-soft">{t('envoyee.texte', { entreprise: o.entreprise.nom })}</p>
      </div>
      <ResumeCandidature c={c} offre={o} />
      <div className="grid gap-2 lg:grid-cols-2 lg:gap-4">
        <CarteTitre icone={FileText} titre={t('dossierTransmis')}>
          <p className="text-sm text-foreground-soft">{t('dossierTransmisTexte')}</p>
          <DocumentsTransmis c={c} />
          <Button asChild variant="outline" className="self-center">
            <Lien to={ROUTES.profilPro('soumis')}>
              <Eye aria-hidden />
              {t('consulterDossier')}
            </Lien>
          </Button>
        </CarteTitre>
        <CarteTitre icone={Route} titre={t('etapesTitre')}>
          <EtapesCandidature c={c} entretiens={entretiens} />
        </CarteTitre>
      </div>
      <Encadre ton="succes" icone={Target}>
        <b className="block">{t('ensuite.titre')}</b>
        {t('ensuite.texte')}
      </Encadre>
      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:justify-center sm:gap-3 lg:px-0">
        <Button asChild size="lg">
          <Lien to={ROUTES.candidature(c.id)}>
            <Bell aria-hidden />
            {t('suivre')}
          </Lien>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Lien to={ROUTES.emploi}>
            <ArrowLeft aria-hidden />
            {t('revenirOffres')}
          </Lien>
        </Button>
      </div>
      <Encadre ton="info" icone={Info}>
        <b>{t('aide.titre')}</b> {t('aide.texte')}
      </Encadre>
    </div>
  )
}

/** « Suivi de ma candidature » : son état, l'offre, le dossier transmis, les étapes, la dernière activité ; contacter, retirer. */
function Suivi({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const navigate = useNavigate()
  const entretiens = useCollection('entretiens')
  const [aRetirer, setARetirer] = useState(false)
  const entretien = entretienDe(entretiens, c.id)
  // Ce qui s'est passé, du plus récent au plus ancien (seulement ce dont on connaît la date).
  const activite = [
    { quand: c.le, texte: t('activite.envoyee') },
    c.vueLe && { quand: c.vueLe, texte: t('activite.consultee') },
    entretien && { quand: entretien.proposeLe, texte: t('activite.entretien') },
  ]
    .filter((x): x is { quand: string; texte: string } => !!x)
    .sort((a, b) => b.quand.localeCompare(a.quand))
  const peutRetirer = c.statut !== 'recrutee' && c.statut !== 'refusee'
  const retirer = async () => {
    try {
      await retirerCandidature(c, entretiens)
      toast(t('retiree'))
      void navigate({ href: ROUTES.candidatures })
    } catch (e) {
      console.error(e)
      toast.error(t('echec'))
    }
  }
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <div className="flex items-center gap-3 px-4 pt-2 lg:px-0">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
          <CalendarClock className="size-6" aria-hidden />
        </span>
        <div className="flex flex-col">
          <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] lg:text-2xl">{t('suivi.titre')}</h1>
          <p className="text-sm text-muted-foreground">{t('suivi.texte')}</p>
        </div>
      </div>
      <ResumeCandidature c={c} offre={o} />
      <div className="grid gap-2 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-4">
        <div className="flex flex-col gap-2 lg:gap-4">
          <CarteTitre icone={Layers} titre={t('offreEntreprise')}>
            <span className="flex items-center gap-3">
              <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-12 shrink-0 rounded-md border border-border text-xs" />
              <b className="flex min-w-0 items-center gap-1.5 text-sm [overflow-wrap:anywhere] text-foreground">
                {o.entreprise.nom}
                {o.entreprise.statut === 'Validée' && <BadgeCheck className="size-4 shrink-0 text-success" aria-label={t('verifiee')} />}
              </b>
            </span>
            <b className="text-base [overflow-wrap:anywhere] text-foreground">{o.titre}</b>
            <span className="flex items-center gap-1.5 text-sm text-foreground-soft">
              <MapPin className="size-4" aria-hidden />
              {lieuOffre(o)}
            </span>
            <Button asChild variant="outline" className="self-start">
              <Lien to={ROUTES.offre(o.id)}>
                <ExternalLink aria-hidden />
                {t('voirOffre')}
              </Lien>
            </Button>
          </CarteTitre>
          <CarteTitre icone={FileText} titre={t('dossierTransmisCourt')}>
            <p className="text-sm text-foreground-soft">{t('dossierTransmisTexte')}</p>
            <DocumentsTransmis c={c} />
            <Button asChild variant="outline" className="self-start">
              <Lien to={ROUTES.profilPro('soumis')}>
                <Eye aria-hidden />
                {t('consulterDossier')}
              </Lien>
            </Button>
          </CarteTitre>
        </div>
        <div className="flex flex-col gap-2 lg:gap-4">
          <CarteTitre icone={Route} titre={t('etapesSuivi')}>
            <EtapesCandidature c={c} entretiens={entretiens} />
          </CarteTitre>
          <CarteTitre icone={Clock} titre={t('activite.titre')}>
            <ul className="flex flex-col">
              {activite.map((a) => (
                <li key={a.texte} className="flex items-start gap-2.5 border-b border-border py-2.5 text-sm last:border-b-0">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 fill-success text-white" aria-hidden />
                  <span className="flex-1 text-foreground">{a.texte}</span>
                  <span className="shrink-0 text-xs text-foreground-soft">{formaterDate(a.quand, 'abregee')}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-border pt-3">
              <NotificationsCandidature c={c} />
            </div>
          </CarteTitre>
        </div>
      </div>
      <div className="grid gap-2 lg:grid-cols-3 lg:items-start lg:gap-4">
        <Encadre ton="info" icone={Lightbulb}>
          <b>{t('conseils.titre')}</b> {t('conseils.texte')}
        </Encadre>
        <div className="flex flex-col gap-1.5 px-4 lg:px-0">
          <Button asChild variant="outline">
            <Lien to={ROUTES.candidature(c.id, 'messages')}>
              <MessageSquare aria-hidden />
              {t('contacter')}
            </Lien>
          </Button>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-success" aria-hidden />
            {t('messagerieOuverte')}
          </span>
        </div>
        {peutRetirer && (
          <div className="flex flex-col gap-1.5 px-4 lg:px-0">
            <Button variant="outline" className="border-destructive text-destructive hover:bg-destructive-soft hover:text-destructive" onClick={() => setARetirer(true)}>
              <Trash2 aria-hidden />
              {t('retirer')}
            </Button>
            <span className="text-xs text-muted-foreground">{t('retirerAide')}</span>
          </div>
        )}
      </div>
      <AlertDialog open={aRetirer} onOpenChange={setARetirer}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmerRetrait.titre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmerRetrait.texte', { offre: o.titre })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('confirmerRetrait.garder')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive-solid" onClick={() => void retirer()}>
              {t('confirmerRetrait.retirer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** « Contacter l'entreprise » : la conversation de la candidature, gardée dans YIBOLO ; l'entreprise est prévenue de chaque message. */
function Messages({ c, offre: o, compte }: { c: Candidature; offre: OffreResumee; compte: Compte }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const etat = useEtatCandidature()(c)
  const messages = useCollection('messagesConsultation').filter((m) => m.candidatureId === c.id)
  const dernier = messages.toSorted((a, b) => b.le.localeCompare(a.le))[0]
  const prevenir = () =>
    notifierEntreprise(c.entrepriseId, { type: 'message', titre: t('messages.notifTitre'), texte: t('messages.notifTexte', { nom: compte.name, offre: o.titre }), vers: ROUTES.entreprise.candidatures(o.id) })
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <div className="flex items-center gap-3 px-4 pt-2 lg:px-0">
        <Button asChild variant="ghost" size="icon" aria-label={t('messages.retour')}>
          <Lien to={ROUTES.candidature(c.id)}>
            <ArrowLeft aria-hidden />
          </Lien>
        </Button>
        <div className="flex flex-col">
          <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] lg:text-2xl">{t('messages.titre')}</h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="size-4" aria-hidden />
            {t('messages.securisee')}
          </p>
        </div>
      </div>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-4">
        <Carte className="gap-4">
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
            <span className="flex min-w-0 flex-1 items-center gap-3">
              <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <b className="text-base [overflow-wrap:anywhere] text-foreground">{o.entreprise.nom}</b>
                <span className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{o.titre}</span>
                <span className="text-xs text-muted-foreground">{[lieuOffre(o), c.reference && t('reference', { reference: c.reference })].filter(Boolean).join(' · ')}</span>
              </span>
            </span>
            <span className="flex flex-col items-start gap-1.5 sm:items-end">
              <BadgeCandidature etat={etat} candidat />
              <Lien to={ROUTES.candidature(c.id)} className="inline-flex items-center gap-1 text-sm font-bold">
                {t('messages.voirCandidature')}
                <ExternalLink className="size-4" aria-hidden />
              </Lien>
            </span>
          </div>
          <Conversation fil={{ candidatureId: c.id }} ouvert moi={compte} nomMoi={compte.name} onEnvoye={prevenir} />
          {dernier?.auteurCompteId === compte.id && (
            <p className="flex items-center justify-center gap-2 self-center rounded-full bg-muted px-4 py-1.5 text-sm text-foreground-soft">
              <Clock className="size-4" aria-hidden />
              {t('messages.enAttente')}
            </p>
          )}
          <Encadre ton="succes" icone={ShieldCheck}>
            <b>{t('messages.pratiquesTitre')}</b> {t('messages.pratiquesTexte')}
          </Encadre>
        </Carte>
        <div className="flex flex-col gap-2 lg:gap-4">
          <CarteTitre icone={FileText} titre={t('messages.aPropos')}>
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex gap-2.5">
                <Send className="mt-0.5 size-4 shrink-0 text-foreground-soft" aria-hidden />
                <span className="flex flex-col">
                  <dt className="font-bold text-foreground">{t('messages.offre')}</dt>
                  <dd className="text-foreground-soft">{o.titre}</dd>
                </span>
              </div>
              <div className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-foreground-soft" aria-hidden />
                <span className="flex flex-col">
                  <dt className="font-bold text-foreground">{t('messages.ville')}</dt>
                  <dd className="text-foreground-soft">{lieuOffre(o)}</dd>
                </span>
              </div>
              <div className="flex gap-2.5">
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-foreground-soft" aria-hidden />
                <span className="flex flex-col">
                  <dt className="font-bold text-foreground">{t('messages.envoyeeLe')}</dt>
                  <dd className="text-foreground-soft">{formaterDate(c.le, 'longue')}</dd>
                </span>
              </div>
              <div className="flex gap-2.5">
                <Send className="mt-0.5 size-4 shrink-0 text-foreground-soft" aria-hidden />
                <span className="flex flex-col items-start gap-1">
                  <dt className="font-bold text-foreground">{t('messages.statut')}</dt>
                  <dd>
                    <BadgeCandidature etat={etat} candidat />
                  </dd>
                </span>
              </div>
            </dl>
          </CarteTitre>
          <Carte className="gap-3">
            <NotificationsCandidature c={c} texte={t('messages.notificationsTexte')} />
          </Carte>
        </div>
      </div>
    </div>
  )
}
