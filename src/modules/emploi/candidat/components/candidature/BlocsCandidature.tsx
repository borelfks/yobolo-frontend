import { useState, type ReactNode } from 'react'
import { lieuOffre } from '@/modules/emploi/candidat/candidatCandidature'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BadgeCheck, Bell, CalendarDays, ChevronDown, CircleCheck, FileText, MapPin, Paperclip } from 'lucide-react'
import { data } from '@/data'
import { useRegions, type OffreResumee } from '@/data/hooks'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { BadgeCandidature } from '@/shared/blocs/BadgesEmploi'
import { Carte, LogoEcole, TitreCarte } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Switch } from '@/shared/shadcn/switch'
import type { Candidature, Compte, Entretien, ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { entretienDe } from '@/shared/utils/entretiens'

/** Le poste en petit : le logo, le poste, l'entreprise (vérifiée) et son lieu. `sansCadre` : dans une carte (le haut de « Postuler »). */
export function CarteOffreMini({ offre: o, sansCadre = false, className }: { offre: OffreResumee; sansCadre?: boolean; className?: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  return (
    <div className={cn('flex min-w-0 items-center gap-3', !sansCadre && 'rounded-lg border border-border bg-card p-3 sm:p-4', className)}>
      <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <b className="text-base leading-snug [overflow-wrap:anywhere] text-foreground">{o.titre}</b>
        <span className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
          {o.entreprise.nom}
          {o.entreprise.statut === 'Validée' && <BadgeCheck className="size-4 text-success" aria-label={t('verifiee')} />}
        </span>
        <span className="flex items-center gap-1.5 text-sm text-foreground-soft">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {lieuOffre(o)}
        </span>
      </span>
    </div>
  )
}

/**
 * Une candidature en une carte, comme l'image du client (« Retirer ma candidature ? », page 8) :
 * le logo, l'entreprise et sa coche bleue, le poste, le lieu et la référence, l'état à droite.
 */
export function CarteCandidature({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const etat = useEtatCandidature()(c)
  return (
    <Carte className="flex-row items-start gap-3 sm:items-center">
      <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
      <span className="flex min-w-0 flex-col gap-1">
        <b className="text-base [overflow-wrap:anywhere] text-foreground">
          {o.entreprise.nom}
          {/* Validée par YIBOLO : la coche bleue seule, collée au nom même s'il passe à la ligne (2026-12-29). */}
          {o.entreprise.statut === 'Validée' && <BadgeCheck className="ml-1.5 inline-block size-[18px] align-text-bottom text-primary" aria-label={t('verifiee')} />}
        </b>
        <b className="text-sm [overflow-wrap:anywhere] text-primary-strong">{o.titre}</b>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground-soft">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 shrink-0" aria-hidden />
            {lieuOffre(o)}
          </span>
          {c.reference && (
            <span className="inline-flex items-center gap-1.5 border-border sm:border-l sm:pl-3">
              <FileText className="size-4 shrink-0" aria-hidden />
              {t('reference', { reference: c.reference })}
            </span>
          )}
        </span>
        {/* Sur téléphone, l'état sous le texte. */}
        <span className="mt-1 sm:hidden">
          <BadgeCandidature etat={etat} candidat />
        </span>
      </span>
      {/* L'état juste après le texte, pas au bord de la carte (2026-12-29). */}
      <span className="ml-4 hidden sm:block">
        <BadgeCandidature etat={etat} candidat />
      </span>
    </Carte>
  )
}

/** Le candidat : sa photo (celle du profil professionnel), son nom, « Dossier YIBOLO validé » et son lieu. */
export function CarteCandidat({ compte, profil, children }: { compte: Compte; profil: ProfilPro; children?: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const photo = profil.photo || compte.avatar
  // Le lieu avec son pays (« Yaoundé, Cameroun ») : celui du profil, sinon celui de la région du compte.
  const regions = useRegions()
  const pays = profil.pays ?? regions.find((r) => r.nom === compte.region || r.id === compte.region)?.pays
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
                {[profil.ville ?? compte.ville, pays].filter(Boolean).join(', ')}
              </span>
            )}
          </span>
        </div>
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
        <span className="inline-flex items-center gap-1.5 text-sm text-foreground-soft">
          <MapPin className="size-4" aria-hidden />
          {lieuOffre(o)}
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

/** Les documents transmis à l'entreprise : le CV YIBOLO, la lettre, les pièces jointes s'il y en a. */
export function DocumentsTransmis({ c }: { c: Candidature }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature' })
  // Les pièces jointes (plusieurs possibles) ; sans elles, une ligne « aucune ».
  const jointes = c.pieces.filter((p) => p.fichierId)
  const lignes = [
    { cle: 'cv', icone: FileText, libelle: c.cvYibolo ? t('cvYibolo') : (c.pieces[0]?.nom ?? t('cv')), ok: true },
    { cle: 'lettre', icone: FileText, libelle: t('lettre'), ok: !!(c.lettre || c.message) },
    ...(jointes.length ? jointes.map((p, i) => ({ cle: `piece-${i}`, icone: Paperclip, libelle: p.nom, ok: true })) : [{ cle: 'piece', icone: Paperclip, libelle: t('pieceAucune'), ok: false }]),
  ]
  return (
    <ul className="flex flex-col gap-2">
      {lignes.map(({ cle, icone: Icone, libelle, ok }) => (
        <li key={cle} className="flex items-center gap-3 rounded-md border border-border px-3 py-2.5 text-sm">
          <Icone className={cn('size-5 shrink-0', cle.startsWith('piece') ? 'text-muted-foreground' : 'text-destructive')} aria-hidden />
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

/**
 * Une carte au titre avec icône (pages de candidature). `pliable` : sur téléphone,
 * le titre plie et déplie la carte, fermée au départ (suivi d'une candidature, 2026-12-29).
 */
export function CarteTitre({ icone: Icone, titre, children, className, pliable = false }: { icone: typeof FileText; titre: string; children: ReactNode; className?: string; pliable?: boolean }) {
  const [ouverte, setOuverte] = useState(false)
  if (!pliable)
    return (
      <Carte className={cn('gap-3', className)}>
        <TitreCarte icone={Icone}>{titre}</TitreCarte>
        {children}
      </Carte>
    )
  return (
    <Carte className={cn('gap-3', !ouverte && 'max-sm:gap-0', className)}>
      <TitreCarte icone={Icone} className="max-sm:hidden">
        {titre}
      </TitreCarte>
      <h2 className="sm:hidden">
        <button type="button" aria-expanded={ouverte} onClick={() => setOuverte(!ouverte)} className="flex min-h-10 w-full items-center gap-2 text-left text-base font-bold text-foreground">
          <Icone className="size-5 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1">{titre}</span>
          <ChevronDown className={cn('size-5 shrink-0 text-foreground-soft transition-transform motion-reduce:transition-none', ouverte && 'rotate-180')} aria-hidden />
        </button>
      </h2>
      <div className={cn('flex flex-col gap-3', !ouverte && 'max-sm:hidden')}>{children}</div>
    </Carte>
  )
}
