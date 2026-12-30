import { Trans, useTranslation } from 'react-i18next'
import { ChevronRight, type LucideIcon } from 'lucide-react'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Pastille, type TonPastille } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { Progress } from '@/shared/shadcn/progress'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'

/*
 * Les cartes d'un tableau de bord (espace pro d'une école, espace entreprise) :
 * « À faire », « Complétude de votre profil », « Actions rapides ».
 */

/** Une tâche du bloc « À faire » : pastille, titre, texte, bouton. */
export type Tache = { id: string; icone: LucideIcon; ton: TonPastille; titre: string; texte: string; action: string; to: string; principale?: boolean; /** Le bouton grisé, sans lien (sa page n'est pas encore ouverte). */ desactive?: boolean }

/** « À faire » : les actions qui attendent le compte (calculées). */
export function CarteAFaire({ taches }: { taches: Tache[] }) {
  const { t } = useTranslation('common', { keyPrefix: 'espacePro.aFaire' })
  return (
    <CartePro titre={t('titre')} action={<span className="text-meta text-muted-foreground">{t('nombre', { count: taches.length })}</span>}>
      {taches.length === 0 ? (
        <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('vide')}</p>
      ) : (
        <ul>
          {taches.map((x) => (
            <li key={x.id} className="flex items-center gap-3 border-t border-border py-3.5">
              <Pastille icone={x.icone} ton={x.ton} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <b className="text-ui text-foreground">{x.titre}</b>
                <span className="text-meta text-muted-foreground">{x.texte}</span>
              </span>
              {x.desactive ? (
                <Button variant={x.principale ? 'default' : 'secondary'} size="sm" className="h-[34px] px-3.5" disabled>
                  {x.action}
                </Button>
              ) : (
                <Button asChild variant={x.principale ? 'default' : 'secondary'} size="sm" className="h-[34px] px-3.5">
                  <Lien to={x.to}>{x.action}</Lien>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </CartePro>
  )
}

/** Une étape du profil : son nom (déjà traduit) et si elle est faite. */
export type EtapeCompletude = { id: string; nom: string; faite: boolean }

/** « Complétude de votre profil » : pourcentage, barre, étapes, prochaine étape (`prochaine` : son nom). */
export function CarteCompletude({ texte, completude, etapes, prochaine, restantes, versProchaine }: { texte: string; completude: number; etapes: EtapeCompletude[]; prochaine?: string; restantes: number; versProchaine?: string }) {
  const { t } = useTranslation('common', { keyPrefix: 'espacePro.completude' })
  return (
    <CartePro titre={t('titre')} description={texte} action={<b className="text-titre-md font-extrabold text-success">{t('pourcent', { pct: completude })}</b>}>
      <Progress value={completude} aria-label={t('aria')} className="bg-success-soft" />
      <ol className="flex flex-wrap gap-x-4 gap-y-2.5 lg:gap-x-[22px]">
        {etapes.map((e) => (
          <li key={e.id} className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <span className={cn('grid size-[22px] shrink-0 place-items-center rounded-full text-xs font-extrabold', e.faite ? 'bg-success text-white' : 'border-2 border-border-strong bg-card')} aria-hidden>
              {e.faite ? '✓' : ''}
            </span>
            {e.nom}
            <span className="sr-only">{e.faite ? t('faite') : t('aFaire')}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2.5 rounded-md bg-success-soft px-3.5 py-3">
        <span className="flex-[1_1_220px] text-sm text-foreground">
          {prochaine ? <Trans t={t} i18nKey="reste" count={restantes} values={{ etape: prochaine }} components={{ b: <b /> }} /> : t('complet')}
        </span>
        {versProchaine && (
          <Button asChild variant="secondary" size="sm" className="h-[34px] px-3.5">
            <Lien to={versProchaine}>{t('finaliser')}</Lien>
          </Button>
        )}
      </div>
    </CartePro>
  )
}

/** Un lien des « Actions rapides » : icône, libellé (déjà traduit), adresse. */
export type ActionRapideLien = { id: string; icone: LucideIcon; libelle: string; to: string }

/** « Actions rapides » : des liens vers les pages de l'espace, choisis par la page. */
export function ActionsRapides({ items }: { items: ActionRapideLien[] }) {
  const { t } = useTranslation('common', { keyPrefix: 'espacePro.rapides' })
  return (
    <CartePro titre={t('titre')} serree>
      <ul>
        {items.map(({ id, icone: Icone, libelle, to }) => (
          <li key={id}>
            <Lien to={to} className="flex items-center gap-2.5 border-t border-border py-[11px] text-sm font-bold text-foreground no-underline hover:text-primary">
              <Icone className="size-[18px] shrink-0 text-primary" aria-hidden />
              <span className="flex-1">{libelle}</span>
              <ChevronRight className="size-4 shrink-0 text-input" aria-hidden />
            </Lien>
          </li>
        ))}
      </ul>
    </CartePro>
  )
}
