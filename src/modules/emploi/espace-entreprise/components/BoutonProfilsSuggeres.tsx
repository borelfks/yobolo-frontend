import { useTranslation } from 'react-i18next'
import { ChevronDown, Sparkles } from 'lucide-react'
import { useNomsDomaines } from '@/data/hooks'
import { talentsPourOffre } from '@/modules/emploi/espace-entreprise/entrepriseTalents'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { Lien } from '@/shared/ui/Lien'
import { etatOffre } from '@/shared/utils/emploi'

/**
 * « Profils suggérés par YIBOLO » (en tête des candidatures et de la page d'une
 * offre, demande du 2026-12-15) : les Talents filtrés sur les domaines et le
 * type de l'offre. Pour une offre (`offreId`), un lien ; sinon, un menu de ses
 * offres en ligne, pour choisir laquelle.
 */
export function BoutonProfilsSuggeres({ offreId }: { offreId?: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const noms = useNomsDomaines()
  const { offres, aujourdhui } = useMonEntreprise()
  const offre = offres.find((o) => o.id === offreId)
  const contenu = (
    <>
      <Sparkles aria-hidden />
      {t('suggeres')}
    </>
  )
  if (offre)
    return (
      <Button asChild variant="secondary">
        <Lien to={talentsPourOffre(offre, noms(offre.domaines))}>{contenu}</Lien>
      </Button>
    )
  const enLigne = offres.filter((o) => etatOffre(o, aujourdhui) !== 'fermee')
  if (enLigne.length === 0) return null
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">
          {contenu}
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel className="text-xs font-bold text-muted-foreground">{t('suggeresPour')}</DropdownMenuLabel>
        {enLigne.map((o) => (
          <DropdownMenuItem key={o.id} asChild className="min-h-10 whitespace-normal">
            <Lien to={talentsPourOffre(o, noms(o.domaines))}>{o.titre}</Lien>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
