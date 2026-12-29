import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ShieldCheck } from 'lucide-react'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { SectionNiu } from '@/modules/compte/auth/components/SectionNiu'
import { SectionRccm } from '@/modules/compte/auth/components/SectionRccm'
import type { DocumentsEntrepriseSaisis } from '@/modules/compte/auth/inscriptionOrganisation'
import { SectionInscription } from '@/modules/compte/auth/components/SectionInscription'
import { Encadre, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { tailleFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { allerALErreur } from '@/shared/utils/erreurs'

/**
 * Étape « Documents » d'une entreprise : le registre du commerce (numéro, date
 * d'immatriculation, extrait), le NIU et son certificat, le justificatif
 * d'adresse et la pièce d'identité du représentant légal. Tout est obligatoire.
 */
export function DocumentsEntreprise({ envoi, onRetour, onValider }: { envoi: boolean; onRetour: () => void; onValider: (d: DocumentsEntrepriseSaisis) => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  const { t: tc } = useTranslation()
  const schema = useMemo(() => {
    const fichier = (message: string) => z.custom<File | null>((v) => v instanceof File, message).refine((f) => !f || f.size <= TAILLE_MAX_DOCUMENT, tc('accords.erreurs.tropLourd'))
    return z.object({
      rccm: z.string().trim().min(4, t('entreprise.erreurs.rccm')),
      dateRccm: z.string().min(1, t('entreprise.erreurs.dateRccm')),
      extrait: fichier(t('entreprise.erreurs.extrait')),
      niu: z.string().trim().min(1, t('verification.errors.niu')),
      certificat: fichier(t('verification.errors.certificat')),
      adresse: fichier(t('entreprise.erreurs.adresse')),
      representant: fichier(t('entreprise.erreurs.representant')),
    })
  }, [t, tc])
  const { register, handleSubmit, setValue, watch, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { rccm: '', dateRccm: '', extrait: null as File | null, niu: '', certificat: null as File | null, adresse: null as File | null, representant: null as File | null } })
  const e = formState.errors
  const certificat = watch('certificat')
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit((v) => {
        if (v.extrait && v.certificat && v.adresse && v.representant) onValider({ rccm: v.rccm.trim(), dateRccm: v.dateRccm, extrait: v.extrait, niu: v.niu.trim(), certificat: v.certificat, adresse: v.adresse, representant: v.representant })
      }, () => allerALErreur())}
    >
      <SectionRccm
        numero={register('rccm')}
        date={register('dateRccm')}
        extrait={watch('extrait')}
        erreurs={{ numero: e.rccm?.message, date: e.dateRccm?.message, extrait: e.extrait?.message }}
        onExtrait={(f) => setValue('extrait', f, { shouldValidate: formState.isSubmitted })}
      />
      <SectionNiu champ={register('niu')} erreur={e.niu?.message} certificat={certificat} erreurCertificat={e.certificat?.message} onCertificat={(f) => setValue('certificat', f, { shouldValidate: formState.isSubmitted })} />
      {/* Les deux autres pièces que YIBOLO vérifie (images du client, 2026-12-15). */}
      <SectionInscription id="titre-pieces-entreprise" titre={t('entreprise.piecesTitre')}>
        {(['adresse', 'representant'] as const).map((cle) => {
          const f = watch(cle)
          return (
            <PieceAJoindre
              key={cle}
              titre={tc(`emploi.pieces.noms.${cle}`)}
              aide={tc('accords.champs.formats')}
              nomFichier={f ? `${f.name} · ${tailleFichier(f.size)}` : undefined}
              erreur={e[cle]?.message}
              onFichier={(x) => setValue(cle, x, { shouldValidate: formState.isSubmitted })}
            />
          )
        })}
      </SectionInscription>
      <Encadre ton="succes" icone={ShieldCheck}>
        {t('verification.confidential')}
      </Encadre>
      <NavigationEtapes onRetour={onRetour} suivant={t('verification.submit')} fleche={false} envoi={envoi} />
    </form>
  )
}
