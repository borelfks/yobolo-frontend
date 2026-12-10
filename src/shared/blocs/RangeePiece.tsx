import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { useCollection } from '@/data'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { tailleFichier, telecharger } from '@/shared/utils/fichiers'

/**
 * Une pièce jointe (RCCM, CV, diplôme, document d'une demande de consultation…) :
 * son nom, son détail, la taille du fichier et « Voir » pour l'ouvrir.
 * Un seul code pour le site et l'admin.
 */
export function RangeePiece({ titre, detail, fichierId }: { titre: string; detail?: string; fichierId?: string }) {
  const { t } = useTranslation()
  const f = useCollection('fichiers').find((x) => x.id === fichierId)
  return (
    <Rangee
      debut={<Pastille icone={FileText} ton="bleu" carree />}
      titre={titre}
      detail={[detail, f && `${f.nom} · ${tailleFichier(f.taille)}`].filter(Boolean).join(' · ')}
      fin={
        f ? (
          <Button variant="outline" size="sm" onClick={() => telecharger(f.dataUrl, f.nom)}>
            {t('piece.voir')}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">{t('piece.sansDocument')}</span>
        )
      }
    />
  )
}
