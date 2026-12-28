import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BadgeCheck, Bell, CalendarDays, CircleCheck, FileText, MapPin, Paperclip, ShieldCheck } from 'lucide-react'
import { data } from '@/data'
import type { OffreResumee } from '@/data/hooks'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { BadgeCandidature } from '@/shared/blocs/BadgesEmploi'
import { Carte, LogoEcole, TitreCarte } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Switch } from '@/shared/shadcn/switch'
import type { Candidature, Compte, Entretien, ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { entretienDe } from '@/shared/utils/entretiens'

/** Le poste en petit : le logo, le poste, l'entreprise (vérifiée) et son lieu. */
export function CarteOffreMini({ offre: o, className }: { offre: OffreResumee; className?: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  return (
    <div className={cn('flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card p-3 sm:p-4', className)}>
      <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <b className="text-base leading-snug [overflow-wrap:anywhere] text-foreground">{o.titre}</b>
        <span className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
          {o.entreprise.nom}
          {o.entreprise.statut === 'Validée' && (
            <>
              <BadgeCheck className="size-4 text-success" aria-hidden />
              <Badge variant="blue">{t('verifiee')}</Badge>
            </>
          )}
        </span>
        <span className="flex items-center gap-1.5 text-sm text-foreground-soft">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {o.ville}
        </span>
      </span>
    </div>
  )
}

/** Le candidat : sa photo (celle du profil professionnel), son nom, « Dossier YIBOLO validé », son lieu et ses compétences principales. */
export function CarteCandidat({ compte, profil, children }: { compte: Compte; profil: ProfilPro; children?: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const photo = profil.photo || compte.avatar
  // Une compétence aussi citée comme outil (« Excel ») ne paraît qu'une fois.
  const competences = [...new Set([...profil.competences, ...(profil.outils ?? [])])].slice(0, 4)
  return (
    <Carte className="gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {photo ? <img src={photo} alt="" className="size-20 shrink-0 rounded-full object-cover" /> : <LogoEcole nom={compte.name} genre="personne" civilite={compte.civilite} className="size-20 shrink-0 rounded-full" />}
          <span className="flex min-w-0 flex-col gap-1.5">
            <span className="flex flex-wrap items-center gap-2">
              <b className="text-lg [overflow-wrap:anywhere] text-foreground">{compte.name}</b>
              <Badge variant="green" className="gap-1">
                <CircleCheck className="size-3.5" aria-hidden />
                {t('dossierValide')}
              </Badge>
            </span>
            {(profil.ville || compte.ville) && (
              <span className="flex items-center gap-1.5 text-sm text-foreground-soft">
                <MapPin className="size-4 shrink-0" aria-hidden />
                {[profil.ville ?? compte.ville, profil.pays].filter(Boolean).join(', ')}
              </span>
            )}
          </span>
        </div>
        {competences.length > 0 && (
          <div className="flex min-w-0 flex-col gap-2 border-border lg:max-w-[50%] lg:border-l lg:pl-5">
            <b className="text-sm text-foreground">{t('competences')}</b>
            <span className="flex flex-wrap gap-1.5">
              {competences.map((c) => (
                <Badge key={c} variant="blue">
                  {c}
                </Badge>
              ))}
            </span>
          </div>
        )}
      </div>
      {children}
    </Carte>
  )
}

/** Une ligne d'une carte : une pastille, un titre et son détail, puis ce qui suit (un bouton, un champ). */
export function LigneDossier({ icone: Icone, titre, detail, fin, className }: { icone: typeof FileText; titre: string; detail?: ReactNode; fin?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 border-t border-border py-3.5 first:border-t-0 sm:flex-row sm:items-start', className)}>
      <span className="flex min-w-0 flex-1 items-start gap-3 sm:max-w-[45%]">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
          <Icone className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="text-sm text-foreground">{titre}</b>
          {detail && <span className="text-xs text-muted-foreground">{detail}</span>}
        </span>
      </span>
      {fin && <div className="flex min-w-0 flex-1 flex-wrap items-start gap-2">{fin}</div>}
    </div>
  )
}

/**
 * Le haut d'une candidature envoyée (« Candidature envoyée », suivi, conversation) :
 * l'entreprise, le poste, son lieu, puis l'état, la référence et la date d'envoi.
 */
export function ResumeCandidature({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const etat = useEtatCandidature()(c)
  return (
    <Carte className="gap-4 lg:flex-row lg:items-center">
      <span className="flex min-w-0 items-center gap-3 lg:w-[32%]">
        <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
        <b className="flex min-w-0 items-center gap-1.5 text-base [overflow-wrap:anywhere] text-foreground">
          {o.entreprise.nom}
          {o.entreprise.statut === 'Validée' && <BadgeCheck className="size-4 shrink-0 text-success" aria-label={t('verifiee')} />}
        </b>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 border-border lg:border-l lg:pl-5">
        <b className="text-lg leading-snug [overflow-wrap:anywhere] text-primary-strong">{o.titre}</b>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground-soft">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden />
            {o.ville}
          </span>
          {o.entreprise.statut === 'Validée' && (
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-success" aria-hidden />
              {t('verifiee')}
            </span>
          )}
        </span>
      </span>
      <span className="flex flex-col items-start gap-1.5 border-border text-sm lg:border-l lg:pl-5">
        {/* « En cours d'examen » : l'entreprise a ouvert le dossier sans décider encore. */}
        {etat === 'nouvelle' && c.vueLe ? <Badge variant="amber">{t('enExamen')}</Badge> : <BadgeCandidature etat={etat} candidat />}
        {c.reference && <span className="text-foreground-soft">{t('reference', { reference: c.reference })}</span>}
        <span className="inline-flex items-center gap-1.5 text-foreground-soft">
          <CalendarDays className="size-4" aria-hidden />
          {t('envoyeeLe', { date: formaterDate(c.le, 'longue') })}
        </span>
      </span>
    </Carte>
  )
}

/** Les documents transmis à l'entreprise : le CV YIBOLO, la lettre, la pièce jointe s'il y en a une. */
export function DocumentsTransmis({ c }: { c: Candidature }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const piece = c.pieces.find((p) => p.fichierId)
  const lignes = [
    { cle: 'cv', icone: FileText, libelle: c.cvYibolo ? t('cvYibolo') : (c.pieces[0]?.nom ?? t('cv')), ok: true },
    { cle: 'lettre', icone: FileText, libelle: t('lettre'), ok: !!(c.lettre || c.message) },
    { cle: 'piece', icone: Paperclip, libelle: piece ? piece.nom : t('pieceAucune'), ok: !!piece },
  ]
  return (
    <ul className="flex flex-col gap-2">
      {lignes.map(({ cle, icone: Icone, libelle, ok }) => (
        <li key={cle} className="flex items-center gap-3 rounded-md border border-border px-3 py-2.5 text-sm">
          <Icone className={cn('size-5 shrink-0', cle === 'piece' ? 'text-muted-foreground' : 'text-destructive')} aria-hidden />
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-foreground">{libelle}</span>
          {ok ? <CircleCheck className="size-5 shrink-0 fill-success text-white" aria-label={t('transmis')} /> : <span className="text-xs text-muted-foreground">—</span>}
        </li>
      ))}
    </ul>
  )
}

/**
 * Les étapes d'une candidature, de l'envoi à la décision : envoyée, dossier
 * consulté (l'entreprise l'a ouvert), présélection / entretien, décision. Une
 * étape faite porte sa date quand on la connaît ; les autres « À venir ».
 * Rien n'est promis : ni entretien, ni acceptation.
 */
export function EtapesCandidature({ c, entretiens, compacte = false }: { c: Candidature; entretiens: Entretien[]; compacte?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature.etapes' })
  const entretien = entretienDe(entretiens, c.id)
  const decide = c.statut === 'recrutee' || c.statut === 'refusee'
  const etapes = [
    { cle: 'envoyee', faite: true, date: c.le },
    { cle: 'consulte', faite: !!c.vueLe || c.statut !== 'nouvelle', date: c.vueLe },
    { cle: 'entretien', faite: !!entretien || c.statut === 'acceptee' || c.statut === 'recrutee', date: entretien?.quand },
    { cle: 'decision', faite: decide, date: undefined },
  ] as const
  return (
    <ol className="flex flex-col">
      {etapes.map((e, i) => (
        <li key={e.cle} className="relative flex gap-3 pb-4 last:pb-0">
          {i < etapes.length - 1 && <span aria-hidden className={cn('absolute top-6 left-[11px] h-[calc(100%-20px)] w-0.5', e.faite ? 'bg-success' : 'bg-border')} />}
          {e.faite ? <CircleCheck className="relative size-6 shrink-0 fill-success text-white" aria-hidden /> : <span aria-hidden className="relative size-6 shrink-0 rounded-full border-2 border-border bg-card" />}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="text-sm text-foreground">{e.cle === 'decision' && decide ? (c.statut === 'recrutee' ? t('decision.recrutee') : t('decision.refusee')) : t(`${e.cle}.titre`)}</b>
            {!compacte && <span className="text-xs text-muted-foreground">{t(`${e.cle}.texte`)}</span>}
          </span>
          {e.faite && e.date ? <span className="shrink-0 text-xs text-foreground-soft">{formaterDate(e.date, compacte ? 'abregee' : 'longue')}</span> : !e.faite && <Badge variant="gray">{t('aVenir')}</Badge>}
        </li>
      ))}
    </ol>
  )
}

/** « Notifications activées » : la personne est prévenue (ou non) des nouvelles de cette candidature. */
export function NotificationsCandidature({ c, texte }: { c: Candidature; texte?: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const actives = c.notifications !== false
  const changer = async (v: boolean) => {
    try {
      await data.update('candidatures', c.id, { notifications: v })
      toast(v ? t('notificationsOn') : t('notificationsOff'))
    } catch {
      toast.error(t('echec'))
    }
  }
  return (
    <label className="flex items-start gap-3">
      <Bell className="mt-0.5 size-5 shrink-0 text-foreground-soft" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-sm text-foreground">{actives ? t('notificationsActives') : t('notificationsCoupees')}</b>
        <span className="text-xs text-muted-foreground">{texte ?? t('notificationsTexte')}</span>
      </span>
      <Switch checked={actives} onCheckedChange={(v) => void changer(v)} aria-label={t('notificationsAria')} />
    </label>
  )
}

/** Une carte au titre avec icône (pages de candidature). */
export function CarteTitre({ icone, titre, children, className }: { icone: typeof FileText; titre: string; children: ReactNode; className?: string }) {
  return (
    <Carte className={cn('gap-3', className)}>
      <TitreCarte icone={icone}>{titre}</TitreCarte>
      {children}
    </Carte>
  )
}
