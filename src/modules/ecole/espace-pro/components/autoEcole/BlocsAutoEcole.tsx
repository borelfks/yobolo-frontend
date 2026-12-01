import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import { Input } from '@/shared/shadcn/input'
import { Switch } from '@/shared/shadcn/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/shadcn/table'
import type { PermisCode, SessionAutoEcole } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { demoDate } from '@/shared/utils/dates'
import { sessionDays, sessionDuration, sessionHours } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { MenuPlus, type ActionMenu } from '@/modules/ecole/espace-pro/components/BlocsPro'

/*
 * Les blocs de l'espace pro d'une auto-école : ses permis et ses prix
 * (« Permis & tarifs »), ses sessions (« Planning »).
 */

/** Le code d'un permis dans une pastille bleu pâle (« B »). */
export function PastillePermis({ code, className }: { code: PermisCode; className?: string }) {
  return (
    <span aria-hidden className={cn('grid size-10 flex-none place-items-center rounded-md bg-primary-tint text-ui font-extrabold text-primary-strong', className)}>
      {code}
    </span>
  )
}

/** Une ligne de « Permis & tarifs » : le permis, « Proposé » (interrupteur), puis son prix en FCFA. */
export function LignePermisTarif({ code, propose, prix, erreur, onPropose, onPrix }: { code: PermisCode; propose: boolean; prix: string; erreur?: string; onPropose: (v: boolean) => void; onPrix: (v: string) => void }) {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.permis' })
  const { t: td } = useTranslation('driving-schools')
  const nom = td('common.licenceTitle', { code, name: td(`permis.${code}.name`) })
  return (
    <div className="flex flex-col gap-2 border-t border-border py-3.5 first:border-t-0">
      <div className="flex flex-wrap items-center gap-3">
        <PastillePermis code={code} />
        <span className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
          <b className="text-ui text-foreground">{nom}</b>
          <span className="text-xs text-muted-foreground">{td(`permis.${code}.duration`)}</span>
        </span>
        <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Switch checked={propose} onCheckedChange={onPropose} aria-label={t('proposeAria', { nom })} />
          {propose ? t('propose') : t('nonPropose')}
        </label>
        <span className="flex items-center gap-2 max-sm:w-full">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={5000}
            value={prix}
            disabled={!propose}
            placeholder={t('prixExemple')}
            aria-label={t('prixAria', { nom })}
            aria-invalid={!!erreur || undefined}
            onChange={(e) => onPrix(e.target.value)}
            className="w-[150px] max-sm:flex-1"
          />
          <span className="text-sm font-semibold text-muted-foreground">FCFA</span>
        </span>
      </div>
      {erreur && (
        <p role="alert" className="text-xs font-semibold text-destructive sm:pl-[52px]">
          {erreur}
        </p>
      )}
    </div>
  )
}

/** Les sessions d'une auto-école (tableau ; cartes sur téléphone), avec Modifier et Supprimer ; une session passée est marquée. */
export function TableauSessions({ sessions, passee, actions }: { sessions: SessionAutoEcole[]; passee: (s: SessionAutoEcole) => boolean; actions: (s: SessionAutoEcole) => ActionMenu[] }) {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.planning' })
  const { t: td } = useTranslation('driving-schools')
  const nom = (c: PermisCode) => td('common.licenceTitle', { code: c, name: td(`permis.${c}.name`) })
  const horaires = (h: string[]) => `${sessionDays(td, h[0] ?? '')} · ${sessionHours(td, h[1] ?? '')}`
  const statut = (s: SessionAutoEcole) => (passee(s) ? <Badge variant="gray">{t('passee')}</Badge> : <Badge variant="green">{td('common.places', { count: s.places })}</Badge>)
  return (
    <>
      <Table className="max-md:hidden">
        <TableHeader>
          <TableRow>
            <TableHead>{t('colonnes.permis')}</TableHead>
            <TableHead>{t('colonnes.debut')}</TableHead>
            <TableHead>{t('colonnes.horaires')}</TableHead>
            <TableHead>{t('colonnes.duree')}</TableHead>
            <TableHead>{t('colonnes.places')}</TableHead>
            <TableHead className="w-12 text-right">
              <span className="sr-only">{t('colonnes.actions')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((s) => (
            <TableRow key={s.id} className={cn(passee(s) && 'text-muted-foreground')}>
              <TableCell className="font-bold">{nom(s.permis)}</TableCell>
              <TableCell>{demoDate(s.debut)}</TableCell>
              <TableCell>{horaires(s.horaires)}</TableCell>
              <TableCell>{sessionDuration(td, s.duree)}</TableCell>
              <TableCell>{statut(s)}</TableCell>
              <TableCell className="text-right">
                <MenuPlus label={t('actionsAria', { nom: nom(s.permis), date: demoDate(s.debut) })} actions={actions(s)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul className="flex flex-col md:hidden">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-start gap-3 border-t border-border py-3 text-sm first:border-t-0">
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <b className="text-foreground">{nom(s.permis)}</b>
              <span className="text-muted-foreground">{td('profile.schedule.debut', { date: demoDate(s.debut), duree: sessionDuration(td, s.duree) })}</span>
              <span className="text-muted-foreground">{horaires(s.horaires)}</span>
              <span className="self-start">{statut(s)}</span>
            </span>
            <MenuPlus label={t('actionsAria', { nom: nom(s.permis), date: demoDate(s.debut) })} actions={actions(s)} />
          </li>
        ))}
      </ul>
    </>
  )
}
