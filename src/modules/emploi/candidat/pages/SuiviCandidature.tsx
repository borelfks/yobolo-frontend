import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, BadgeCheck, CalendarClock, CircleCheck, Clock, ExternalLink, Eye, FileText, Layers, Lightbulb, Lock, MapPin, MessageSquare, Route, Send, ShieldCheck, Trash2 } from 'lucide-react'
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
import { Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { CarteVerte } from '@/shared/blocs/RubriquesPliables'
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

const VUES = ['', 'messages'] as const
type Vue = (typeof VUES)[number]

/**
 * Une candidature, vue par le candidat dans « Mon compte » (document du client,
 * pages 6 et 7, 2026-12-28 ; « Candidature envoyée » est au bout de « Postuler ») : « Suivi de ma
 * candidature » (les étapes, le dossier transmis, la dernière activité, les
 * notifications, contacter l'entreprise, retirer), et « Contacter
 * l'entreprise » (la conversation, gardée dans YIBOLO). Rien n'y est promis.
 */
export function SuiviCandidature() {
  const { id = '', tab = '' } = useParams({ strict: false })
  // L'ancienne adresse « …/envoyee » : la confirmation est maintenant au bout de « Postuler » ; ici, le suivi.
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
  if (vue === 'messages') return <Messages c={c} offre={o} compte={account} />
  return <Suivi c={c} offre={o} />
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
          <CarteTitre icone={Layers} titre={t('offreEntreprise')} pliable>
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
          <CarteTitre icone={FileText} titre={t('dossierTransmisCourt')} pliable>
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
      <Encadre ton="info" icone={Lightbulb} className="max-lg:mx-4">
        <b>{t('conseils.titre')}</b> {t('conseils.texte')}
      </Encadre>
      {/* Les deux actions dans le pied collé en bas de l'écran, comme les autres pages : l'une au-dessus de l'autre sur téléphone
          (« Contacter l'entreprise » en haut), sans texte ; sur ordinateur, côte à côte à droite, chacune avec son explication juste en dessous (2026-12-29). */}
      <PiedFormulaire>
        {peutRetirer && (
          <div className="flex flex-col gap-1.5 lg:w-64">
            <Button variant="outline" className="w-full border-destructive bg-card text-destructive hover:bg-destructive-soft hover:text-destructive" onClick={() => setARetirer(true)}>
              <Trash2 aria-hidden />
              {t('retirer')}
            </Button>
            <span className="hidden text-center text-xs leading-snug text-muted-foreground lg:block">{t('retirerAide')}</span>
          </div>
        )}
        <div className="flex flex-col gap-1.5 lg:w-64">
          <Button asChild variant="outline" className="w-full bg-card">
            <Lien to={ROUTES.candidature(c.id, 'messages')}>
              <MessageSquare aria-hidden />
              {t('contacter')}
            </Lien>
          </Button>
          <span className="hidden items-start justify-center gap-1.5 text-center text-xs leading-snug text-muted-foreground lg:flex">
            <span className="mt-1 size-2 shrink-0 rounded-full bg-success" aria-hidden />
            {t('messagerieOuverte')}
          </span>
        </div>
      </PiedFormulaire>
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
        <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
          {/* La conversation, à la façon de WhatsApp (2026-12-29) : l'entreprise en tête, les bulles, la barre d'envoi. */}
          <Conversation
            fil={{ candidatureId: c.id }}
            ouvert
            moi={compte}
            nomMoi={compte.name}
            onEnvoye={prevenir}
            messagerie={{
              entete: (
                <>
                  <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-11 shrink-0 rounded-full border border-border text-xs" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="truncate text-sm text-foreground">{o.entreprise.nom}</b>
                    <span className="truncate text-xs text-muted-foreground">{o.titre}</span>
                  </span>
                  <Lien to={ROUTES.candidature(c.id)} className="inline-flex shrink-0 items-center gap-1 text-xs font-bold">
                    {t('messages.voirCandidature')}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </Lien>
                </>
              ),
            }}
          />
          {dernier?.auteurCompteId === compte.id && (
            <p className="flex items-center justify-center gap-2 self-center rounded-full bg-muted px-4 py-1.5 text-sm text-foreground-soft">
              <Clock className="size-4" aria-hidden />
              {t('messages.enAttente')}
            </p>
          )}
          {/* Pliable sur téléphone, fermée au départ (2026-12-29), comme les autres cartes de la page. */}
          <CarteVerte icone={ShieldCheck} titre={t('messages.pratiquesCarte')}>
            <p className="text-sm text-foreground-soft">{t('messages.pratiquesTexte')}</p>
          </CarteVerte>
        </div>
        {/* Sur téléphone, ni « À propos de cette candidature » ni les notifications (2026-12-29) : la conversation seule. */}
        <div className="flex flex-col gap-2 max-sm:hidden lg:gap-4">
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
