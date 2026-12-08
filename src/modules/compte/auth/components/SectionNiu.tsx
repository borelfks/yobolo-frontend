import type { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { SectionInscription } from '@/modules/compte/auth/components/SectionInscription'
import { Champ, ChampTexte, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { tailleFichier } from '@/shared/utils/fichiers'

/** « Numéro de contribuable » de l'étape Documents (école et entreprise) : le NIU et son certificat. */
export function SectionNiu({ champ, erreur, certificat, erreurCertificat, onCertificat }: { champ: UseFormRegisterReturn; erreur?: string; certificat: File | null; erreurCertificat?: string; onCertificat: (f: File) => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription.verification' })
  const { t: tc } = useTranslation()
  return (
    <SectionInscription id="titre-niu" titre={t('niuTitle')}>
      <Champ id="insc-niu" label={t('niu')} requis erreur={erreur}>
        <ChampTexte id="insc-niu" placeholder={t('niuExample')} aria-invalid={!!erreur || undefined} {...champ} />
      </Champ>
      <PieceAJoindre titre={t('certificat')} aide={tc('accords.champs.formats')} nomFichier={certificat ? `${certificat.name} · ${tailleFichier(certificat.size)}` : undefined} erreur={erreurCertificat} onFichier={onCertificat} />
    </SectionInscription>
  )
}
