import type { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Champ, ChampTexte, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { tailleFichier } from '@/shared/utils/fichiers'

/** « Registre du commerce » de l'étape Documents (entreprise, cabinet de conseil) : numéro, date d'immatriculation et extrait. */
export function SectionRccm({
  numero,
  date,
  extrait,
  erreurs,
  onExtrait,
}: {
  numero: UseFormRegisterReturn
  date: UseFormRegisterReturn
  extrait: File | null
  erreurs: { numero?: string; date?: string; extrait?: string }
  onExtrait: (f: File) => void
}) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription.entreprise' })
  const { t: tc } = useTranslation()
  return (
    <section className="flex flex-col gap-3.5" aria-labelledby="titre-rccm">
      <div className="flex flex-col gap-0.5">
        <h3 id="titre-rccm" className="text-base font-bold text-foreground">
          {t('rccmTitre')}
        </h3>
        <p className="text-xs text-muted-foreground">{t('rccmAide')}</p>
      </div>
      <div className="grid items-start gap-3.5 sm:grid-cols-2">
        <Champ id="insc-rccm" label={t('rccm')} requis erreur={erreurs.numero}>
          <ChampTexte id="insc-rccm" placeholder={t('rccmExemple')} aria-invalid={!!erreurs.numero || undefined} {...numero} />
        </Champ>
        <Champ id="insc-date-rccm" label={t('dateRccm')} requis erreur={erreurs.date}>
          <ChampTexte id="insc-date-rccm" type="date" aria-invalid={!!erreurs.date || undefined} {...date} />
        </Champ>
      </div>
      <PieceAJoindre titre={t('extrait')} aide={tc('accords.champs.formats')} nomFichier={extrait ? `${extrait.name} · ${tailleFichier(extrait.size)}` : undefined} erreur={erreurs.extrait} onFichier={onExtrait} />
    </section>
  )
}
