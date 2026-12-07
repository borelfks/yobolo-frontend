import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { cn } from '@/shared/utils/cn'
import { GROUPES_MENU } from './navigation'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'

/**
 * Le menu de l'administration (planche « Vue d'ensemble ») : groupes en
 * petites capitales, rubriques avec icône, rubrique active soulignée à gauche
 * en bleu. « Équipe » seulement pour le super administrateur.
 */
export function MenuLateral({ estSuper, surClic }: { estSuper: boolean; surClic?: () => void }) {
  const { t } = useTranslation('admin-cadre')
  const compteurs = {
    signalements: useContenusDuSite().signalements.filter((s) => s.statut === 'a-traiter').length,
    assistance: useCollection('demandesAssistance').filter((d) => d.statut === 'Envoyée').length,
    // Utilisateurs : les entreprises, les profils professionnels et les consultants qui attendent une décision.
    entreprises:
      useCollection('entreprises').filter((e) => e.statut === 'En attente').length +
      useCollection('profilsPro').filter((p) => p.statut === 'En attente').length +
      useCollection('experts').filter((x) => x.statut === 'En attente').length,
  }
  return (
    <nav aria-label={t('menu.aria')} className="flex flex-col pt-1 pb-2.5">
      {GROUPES_MENU.map((groupe) => (
        <div key={groupe.id} className="flex flex-col">
          <p className="px-4 pt-3.5 pb-1 text-legende font-extrabold tracking-[0.06em] text-subtle-foreground uppercase">{t(`menu.groupes.${groupe.id}`)}</p>
          {groupe.rubriques
            .filter((r) => estSuper || !r.superSeulement)
            .map(({ id, to, icone: Icone, compteur }) => (
              <Link
                key={id}
                to={to}
                // Une rubrique s'ouvre toujours sur son premier onglet (sans garder l'onglet de l'adresse actuelle).
                params={{}}
                onClick={surClic}
                activeOptions={{ exact: id === 'apercu', includeSearch: false }}
                className={cn(
                  'flex min-h-[42px] w-full items-center gap-2.5 border-l-[3px] border-transparent px-4 py-2 text-sm font-semibold text-foreground-soft no-underline outline-none hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                  'aria-[current=page]:border-primary aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-strong',
                )}
              >
                <Icone className="size-[18px] flex-none" aria-hidden />
                <span className="flex-1">{t(`menu.items.${id}`)}</span>
                {compteur && compteurs[compteur] > 0 && (
                  <span className="ml-auto grid h-5 min-w-[22px] place-items-center rounded-full bg-destructive px-[7px] text-legende font-extrabold text-white">{compteurs[compteur]}</span>
                )}
              </Link>
            ))}
        </div>
      ))}
    </nav>
  )
}
