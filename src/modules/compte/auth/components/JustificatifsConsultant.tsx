import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getYear } from 'date-fns'
import { ShieldCheck } from 'lucide-react'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { SectionNiu } from '@/modules/compte/auth/components/SectionNiu'
import { SectionRccm } from '@/modules/compte/auth/components/SectionRccm'
import type { JustificatifsConsultantSaisis } from '@/modules/compte/auth/inscriptionOrganisation'
import { CaseACocher, Champ, ChampTexte, Encadre, ListeDeroulante, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import type { GenreConsultant } from '@/shared/types'
import { tailleFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

type Diplome = { intitule: string; organisme: string; annee: string; document: File | null }
const diplomeVide = (): Diplome => ({ intitule: '', organisme: '', annee: '', document: null })
/** Les années proposées pour un diplôme : de l'année en cours à 1960. */
const ANNEES = Array.from({ length: getYear(new Date()) - 1959 }, (_, i) => String(getYear(new Date()) - i))
const nomDuFichier = (f: File | null) => (f ? `${f.name} · ${tailleFichier(f.size)}` : undefined)

/**
 * Étape « Justificatifs » d'un consultant (décision du 2026-12-07) : la pièce
 * d'identité (indépendant) ou le registre du commerce (cabinet), le CV, au
 * moins un diplôme ou une certification avec son document, le NIU et son
 * certificat, et la déclaration sur l'honneur. YIBOLO vérifie le tout avant de
 * montrer le consultant ; les documents ne sont vus que par l'équipe.
 */
export function JustificatifsConsultant({ genre, envoi, onRetour, onValider }: { genre: GenreConsultant; envoi: boolean; onRetour: () => void; onValider: (j: JustificatifsConsultantSaisis) => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  const { t: tc } = useTranslation()
  const cabinet = genre === 'cabinet'
  const schema = useMemo(() => {
    const fichier = (message: string) => z.custom<File | null>((v) => v instanceof File, message).refine((f) => !f || f.size <= TAILLE_MAX_DOCUMENT, tc('accords.erreurs.tropLourd'))
    const facultatif = z.custom<File | null>((v) => v === null || v instanceof File).refine((f) => !f || f.size <= TAILLE_MAX_DOCUMENT, tc('accords.erreurs.tropLourd'))
    return z
      .object({
        identite: cabinet ? facultatif : fichier(t('consultant.erreurs.identite')),
        cv: fichier(t('consultant.erreurs.cv')),
        diplomes: z
          .array(
            z.object({
              intitule: z.string().trim().min(2, t('consultant.erreurs.intitule')),
              organisme: z.string().trim().min(2, t('consultant.erreurs.organisme')),
              annee: z.string().min(1, t('consultant.erreurs.annee')),
              document: fichier(t('consultant.erreurs.document')),
            }),
          )
          .min(1),
        rccm: z.string().trim(),
        dateRccm: z.string(),
        extrait: facultatif,
        niu: z.string().trim().min(1, t('verification.errors.niu')),
        certificat: fichier(t('verification.errors.certificat')),
        certifie: z.boolean().refine((v) => v, t('consultant.erreurs.certifie')),
      })
      .refine((v) => !cabinet || v.rccm.length >= 4, { path: ['rccm'], message: t('entreprise.erreurs.rccm') })
      .refine((v) => !cabinet || !!v.dateRccm, { path: ['dateRccm'], message: t('entreprise.erreurs.dateRccm') })
      .refine((v) => !cabinet || !!v.extrait, { path: ['extrait'], message: t('entreprise.erreurs.extrait') })
  }, [t, tc, cabinet])
  const { register, watch, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { identite: null as File | null, cv: null as File | null, diplomes: [diplomeVide()], rccm: '', dateRccm: '', extrait: null as File | null, niu: '', certificat: null as File | null, certifie: false },
  })
  const e = formState.errors
  const valider = formState.isSubmitted
  const diplomes = watch('diplomes')
  const majDiplome = (i: number, champs: Partial<Diplome>) =>
    setValue(
      'diplomes',
      diplomes.map((d, k) => (k === i ? { ...d, ...champs } : d)),
      { shouldValidate: valider },
    )

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit((v) => {
        if (!v.cv || !v.certificat) return
        onValider({
          identite: v.identite,
          cv: v.cv,
          diplomes: v.diplomes.flatMap((d) => (d.document ? [{ intitule: d.intitule.trim(), organisme: d.organisme.trim(), annee: d.annee, document: d.document }] : [])),
          rccm: cabinet && v.extrait ? { numero: v.rccm.trim(), date: v.dateRccm, extrait: v.extrait } : undefined,
          niu: v.niu.trim(),
          certificat: v.certificat,
        })
      })}
    >
      {cabinet ? (
        <SectionRccm
          numero={register('rccm')}
          date={register('dateRccm')}
          extrait={watch('extrait')}
          erreurs={{ numero: e.rccm?.message, date: e.dateRccm?.message, extrait: e.extrait?.message }}
          onExtrait={(f) => setValue('extrait', f, { shouldValidate: valider })}
        />
      ) : (
        <section className="flex flex-col gap-2.5" aria-labelledby="titre-identite">
          <div className="flex flex-col gap-0.5">
            <h3 id="titre-identite" className="text-base font-bold text-foreground">
              {t('consultant.identiteTitre')}
            </h3>
            <p className="text-xs font-medium text-muted-foreground">{t('consultant.identiteAide')}</p>
          </div>
          <PieceAJoindre titre={t('consultant.identite')} aide={tc('accords.champs.formats')} nomFichier={nomDuFichier(watch('identite'))} erreur={e.identite?.message} onFichier={(f) => setValue('identite', f, { shouldValidate: valider })} />
        </section>
      )}

      <section className="flex flex-col gap-2.5 border-t border-border pt-3.5" aria-labelledby="titre-parcours">
        <div className="flex flex-col gap-0.5">
          <h3 id="titre-parcours" className="text-base font-bold text-foreground">
            {t('consultant.parcoursTitre')}
          </h3>
          <p className="text-xs font-medium text-muted-foreground">{t('consultant.parcoursAide')}</p>
        </div>
        <PieceAJoindre titre={t('consultant.cv')} aide={tc('accords.champs.formats')} nomFichier={nomDuFichier(watch('cv'))} erreur={e.cv?.message} onFichier={(f) => setValue('cv', f, { shouldValidate: valider })} />
        {diplomes.map((d, i) => {
          const err = e.diplomes?.[i]
          const id = `insc-diplome-${i}`
          return (
            <div key={i} role="group" aria-label={t('consultant.diplome', { n: i + 1 })} className="flex flex-col gap-3 rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-ui text-foreground">{t('consultant.diplome', { n: i + 1 })}</b>
                {diplomes.length > 1 && (
                  <Button
                    type="button"
                    variant="link"
                    className="ml-auto text-destructive-hover"
                    onClick={() =>
                      setValue(
                        'diplomes',
                        diplomes.filter((_, k) => k !== i),
                        { shouldValidate: valider },
                      )
                    }
                  >
                    {tc('accords.retirer')}
                  </Button>
                )}
              </div>
              <Champ id={`${id}-intitule`} label={t('consultant.intitule')} requis erreur={err?.intitule?.message}>
                <ChampTexte id={`${id}-intitule`} value={d.intitule} onChange={(ev) => majDiplome(i, { intitule: ev.target.value })} placeholder={t('consultant.intituleExemple')} aria-invalid={!!err?.intitule || undefined} />
              </Champ>
              <div className="grid items-start gap-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Champ id={`${id}-organisme`} label={t('consultant.organisme')} requis erreur={err?.organisme?.message}>
                  <ChampTexte id={`${id}-organisme`} value={d.organisme} onChange={(ev) => majDiplome(i, { organisme: ev.target.value })} placeholder={t('consultant.organismeExemple')} aria-invalid={!!err?.organisme || undefined} />
                </Champ>
                <Champ id={`${id}-annee`} label={t('consultant.annee')} requis erreur={err?.annee?.message}>
                  <ListeDeroulante id={`${id}-annee`} grand valeur={d.annee} onChange={(annee) => majDiplome(i, { annee })} placeholder={t('consultant.choisirAnnee')} invalide={!!err?.annee} options={ANNEES.map((a) => ({ value: a, label: a }))} />
                </Champ>
              </div>
              <PieceAJoindre titre={t('consultant.document')} aide={tc('accords.champs.formats')} nomFichier={nomDuFichier(d.document)} erreur={err?.document?.message} onFichier={(f) => majDiplome(i, { document: f })} />
            </div>
          )
        })}
        <Button type="button" variant="link" className="self-start" onClick={() => setValue('diplomes', [...diplomes, diplomeVide()])}>
          + {t('consultant.ajouterDiplome')}
        </Button>
      </section>

      <SectionNiu champ={register('niu')} erreur={e.niu?.message} certificat={watch('certificat')} erreurCertificat={e.certificat?.message} onCertificat={(f) => setValue('certificat', f, { shouldValidate: valider })} />

      <div className="flex flex-col gap-1.5">
        <CaseACocher className="items-start [&>button]:mt-0.5" label={t('consultant.certifie')} checked={watch('certifie')} onCheckedChange={(v) => setValue('certifie', v === true, { shouldValidate: valider })} aria-invalid={!!e.certifie || undefined} />
        {e.certifie && <p className="text-xs font-semibold text-destructive">{e.certifie.message}</p>}
      </div>
      <Encadre ton="succes" icone={ShieldCheck}>
        {t('verification.confidential')}
      </Encadre>
      <NavigationEtapes onRetour={onRetour} suivant={t('verification.submit')} fleche={false} envoi={envoi} />
    </form>
  )
}
