import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ShieldCheck } from 'lucide-react'
import { PAR_TYPE, type TypeEtablissement } from '@/modules/compte/auth/authInscription'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { SectionNiu } from '@/modules/compte/auth/components/SectionNiu'
import type { DocumentsEcoleSaisis } from '@/modules/compte/auth/inscriptionOrganisation'
import { Encadre } from '@/shared/blocs/Formulaire'
import { ListeAccords } from '@/shared/forms/Accords'
import { accordVide, erreursAccord, NATURES, schemaAccord } from '@/shared/utils/accords'
import { TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { allerALErreur } from '@/shared/utils/erreurs'

/**
 * Étape « Documents » d'une école (canevas « École · 4. Vérification ») : au
 * moins un accord de création et un d'ouverture (autorité proposée selon le
 * type d'établissement), puis le NIU et son certificat.
 */
export function DocumentsEcole({ typeEtab, envoi, onRetour, onValider }: { typeEtab: TypeEtablissement; envoi: boolean; onRetour: () => void; onValider: (d: DocumentsEcoleSaisis) => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription.verification' })
  const { t: tc } = useTranslation()
  const regles = PAR_TYPE[typeEtab]
  const schema = useMemo(
    () =>
      z.object({
        creation: z.array(schemaAccord(tc)).min(1),
        ouverture: z.array(schemaAccord(tc)).min(1),
        niu: z.string().trim().min(1, t('errors.niu')),
        certificat: z
          .custom<File | null>((v) => v instanceof File, t('errors.certificat'))
          .refine((f) => !f || f.size <= TAILLE_MAX_DOCUMENT, tc('accords.erreurs.tropLourd')),
      }),
    [t, tc],
  )
  const { register, watch, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { creation: [accordVide(regles.autorite)], ouverture: [accordVide(regles.autorite)], niu: '', certificat: null as File | null },
  })
  const e = formState.errors
  const saisis = { creation: watch('creation'), ouverture: watch('ouverture') }
  return (
    <form noValidate onSubmit={(ev) => void handleSubmit(onValider, () => allerALErreur())(ev)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-3.5">
        {NATURES.map((n, k) => (
          <ListeAccords
            key={n}
            nature={n}
            grand
            className={k ? 'border-t border-border pt-3.5' : undefined}
            autoriteParDefaut={regles.autorite}
            exempleNumero={t(`exemples.${regles.exemple}`)}
            saisis={saisis[n]}
            onChange={(liste) => setValue(n, liste, { shouldValidate: formState.isSubmitted })}
            erreurs={(i) => erreursAccord(e[n]?.[i])}
          />
        ))}
        <SectionNiu champ={register('niu')} erreur={e.niu?.message} certificat={watch('certificat')} erreurCertificat={e.certificat?.message} onCertificat={(f) => setValue('certificat', f, { shouldValidate: formState.isSubmitted })} />
        <Encadre ton="succes" icone={ShieldCheck}>
          {t('confidential')}
        </Encadre>
      </div>
      <NavigationEtapes onRetour={onRetour} suivant={t('submit')} fleche={false} envoi={envoi} />
    </form>
  )
}
