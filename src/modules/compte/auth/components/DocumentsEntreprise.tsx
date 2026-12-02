import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ShieldCheck } from 'lucide-react'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { SectionNiu } from '@/modules/compte/auth/components/SectionNiu'
import type { DocumentsEntrepriseSaisis } from '@/modules/compte/auth/inscriptionOrganisation'
import { Champ, ChampTexte, Encadre, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { tailleFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

/**
 * Étape « Documents » d'une entreprise : le registre du commerce (numéro, date
 * d'immatriculation, extrait), puis le NIU et son certificat. Tout est obligatoire.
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
    })
  }, [t, tc])
  const { register, handleSubmit, setValue, watch, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { rccm: '', dateRccm: '', extrait: null as File | null, niu: '', certificat: null as File | null } })
  const e = formState.errors
  const extrait = watch('extrait')
  const certificat = watch('certificat')
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit((v) => {
        if (v.extrait && v.certificat) onValider({ rccm: v.rccm.trim(), dateRccm: v.dateRccm, extrait: v.extrait, niu: v.niu.trim(), certificat: v.certificat })
      })}
    >
      <section className="flex flex-col gap-3.5" aria-labelledby="titre-rccm">
        <div className="flex flex-col gap-0.5">
          <h3 id="titre-rccm" className="text-base font-bold text-foreground">
            {t('entreprise.rccmTitre')}
          </h3>
          <p className="text-xs text-muted-foreground">{t('entreprise.rccmAide')}</p>
        </div>
        <div className="grid items-start gap-3.5 sm:grid-cols-2">
          <Champ id="insc-rccm" label={t('entreprise.rccm')} requis erreur={e.rccm?.message}>
            <ChampTexte id="insc-rccm" placeholder={t('entreprise.rccmExemple')} aria-invalid={!!e.rccm || undefined} {...register('rccm')} />
          </Champ>
          <Champ id="insc-date-rccm" label={t('entreprise.dateRccm')} requis erreur={e.dateRccm?.message}>
            <ChampTexte id="insc-date-rccm" type="date" aria-invalid={!!e.dateRccm || undefined} {...register('dateRccm')} />
          </Champ>
        </div>
        <PieceAJoindre
          titre={t('entreprise.extrait')}
          aide={tc('accords.champs.formats')}
          nomFichier={extrait ? `${extrait.name} · ${tailleFichier(extrait.size)}` : undefined}
          erreur={e.extrait?.message}
          onFichier={(f) => setValue('extrait', f, { shouldValidate: formState.isSubmitted })}
        />
      </section>
      <SectionNiu champ={register('niu')} erreur={e.niu?.message} certificat={certificat} erreurCertificat={e.certificat?.message} onCertificat={(f) => setValue('certificat', f, { shouldValidate: formState.isSubmitted })} />
      <Encadre ton="succes" icone={ShieldCheck}>
        {t('verification.confidential')}
      </Encadre>
      <NavigationEtapes onRetour={onRetour} suivant={t('verification.submit')} fleche={false} envoi={envoi} />
    </form>
  )
}
