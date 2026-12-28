import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { BarreEtapes } from '@/shared/blocs/Formulaire'

const ETAPES = ['profil', 'justificatifs', 'verification'] as const

/**
 * Le haut d'une étape du dossier du candidat : son titre, sa phrase, puis les
 * trois étapes en cercles (Profil, Justificatifs, Vérification), avec leur
 * état (Complété, En cours, À venir), et ce qui suit (un encadré, des puces).
 */
export function EnTeteDossier({ etape, titre, texte, children }: { etape: 0 | 1 | 2; titre: string; texte: string; children?: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier.etapes' })
  return (
    <CarteCompte className="gap-5">
      <EnTeteCompte titre={titre} texte={texte} />
      <BarreEtapes
        cercles
        nombre={3}
        courante={etape}
        noms={ETAPES.map((e) => t(`noms.${e}`))}
        etats={ETAPES.map((e, i) => (i < etape ? t(`faites.${e}`) : i === etape ? t('enCours') : t('aVenir')))}
      />
      {children}
    </CarteCompte>
  )
}
