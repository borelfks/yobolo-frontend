import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { aChange } from '@/shared/utils/modifications'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { data } from '@/data'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { Etablissement, PermisCode } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'
import { ORDRE_PERMIS } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { ecoleUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { CartePro, EntetePro, ListeLibre, SquelettePro } from '@/shared/blocs/BlocsPro'
import { LignePermisTarif } from '@/modules/ecole/espace-pro/components/autoEcole/BlocsAutoEcole'
import { GardeType } from '@/modules/ecole/espace-pro/components/GardeType'
import { sansVides } from '@/modules/ecole/espace-pro/proData'
import { PiedFormulaire } from '@/shared/blocs/Formulaire'

/**
 * « Permis & tarifs » (espace pro d'une auto-école) : les permis qu'elle
 * propose, son prix pour chacun, puis ce que comprend son tarif. Sa fiche
 * publique (Formations & Permis, Tarifs, page d'un permis) suit.
 */
export function PermisEtTarifs() {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.permis' })
  return (
    <GardeType pour="auto-ecole">
      <div className="flex flex-col gap-2">
        <EntetePro miettes={[{ label: t('titre') }]} titre={t('titre')} sousTitre={t('sousTitre')} />
        <ChargementDonnees fallback={<SquelettePro cartes={2} entete={false} />}>
          <FormulairePermis />
        </ChargementDonnees>
      </div>
    </GardeType>
  )
}

function FormulairePermis() {
  const { ecole } = useMonEcole()
  // La clé remet le formulaire à zéro quand les données enregistrées changent (après « Enregistrer »).
  return <Formulaire key={JSON.stringify([ecole.permis, ecole.tarifs, ecole.inclus])} ecole={ecole} />
}

function Formulaire({ ecole }: { ecole: Etablissement }) {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.permis' })
  const { t: tp } = useTranslation('pro')
  const schema = useMemo(
    () =>
      z
        .object({
          lignes: z.array(z.object({ code: z.enum(ORDRE_PERMIS as [PermisCode, ...PermisCode[]]), propose: z.boolean(), prix: z.string() })),
          inclus: z.array(z.string()),
        })
        .superRefine((v, ctx) => {
          if (!v.lignes.some((l) => l.propose)) ctx.addIssue({ code: 'custom', path: ['lignes'], message: t('erreurs.aucun') })
          v.lignes.forEach((l, i) => {
            if (l.propose && !(Number(l.prix) >= 1000)) ctx.addIssue({ code: 'custom', path: ['lignes', i, 'prix'], message: t('erreurs.prix') })
          })
        }),
    [t],
  )
  type Valeurs = z.infer<typeof schema>
  const depart: Valeurs = {
    lignes: ORDRE_PERMIS.map((code) => ({ code, propose: (ecole.permis ?? []).includes(code), prix: ecole.tarifs?.[code] ? String(ecole.tarifs[code]) : '' })),
    inclus: ecole.inclus ?? [],
  }
  const { watch, setValue, handleSubmit, formState, reset } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  const lignes = watch('lignes')
  const inclus = watch('inclus')
  const erreurs = formState.errors
  const modifie = aChange({ lignes, inclus }, depart)

  const enregistrer = async (v: Valeurs) => {
    const proposes = v.lignes.filter((l) => l.propose)
    await data.update('etablissements', ecole.id, {
      permis: proposes.map((l) => l.code),
      tarifs: Object.fromEntries(proposes.map((l) => [l.code, Number(l.prix)])),
      inclus: sansVides(v.inclus),
    })
    toast.success(tp('commun.enregistre'))
  }
  const changer = (i: number, champ: 'propose' | 'prix', valeur: boolean | string) =>
    setValue('lignes', lignes.map((l, k) => (k === i ? { ...l, [champ]: valeur } : l)), { shouldValidate: formState.isSubmitted })

  return (
    <form noValidate onSubmit={handleSubmit(enregistrer, () => toast.error(t('erreurs.corriger')))} className="flex flex-col gap-2">
      <CartePro titre={t('vosPermis')} description={t('vosPermisAide')}>
        <div>
          {lignes.map((l, i) => (
            <LignePermisTarif key={l.code} code={l.code} propose={l.propose} prix={l.prix} erreur={erreurs.lignes?.[i]?.prix?.message} onPropose={(v) => changer(i, 'propose', v)} onPrix={(v) => changer(i, 'prix', v)} />
          ))}
        </div>
        {erreurs.lignes?.root?.message && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {erreurs.lignes.root.message}
          </p>
        )}
        {erreurs.lignes?.message && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {erreurs.lignes.message}
          </p>
        )}
      </CartePro>
      <CartePro titre={t('inclusTitre')} description={t('inclusAide')}>
        <ListeLibre id="permis-inclus" valeurs={inclus} onChange={(v) => setValue('inclus', v)} textes={{ aria: (n) => t('inclus.aria', { n }), retirer: (n) => t('inclus.retirer', { n }), ajouter: t('inclus.ajouter'), exemple: t('inclus.exemple') }} />
      </CartePro>
      <PiedFormulaire modifie={modifie}>
        <Button asChild variant="link" className="mr-auto max-sm:w-full">
          <Lien to={ecoleUrl(ecole, 'tarifs')}>{t('voirTarifs')}</Lien>
        </Button>
        <Button type="button" variant="outline" disabled={!modifie} onClick={() => (reset(depart), toast(tp('commun.annule')))}>
          {tp('commun.annuler')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!modifie}>
          {tp('commun.enregistrerModifications')}
        </Button>
      </PiedFormulaire>
      <p className="px-1 text-meta text-muted-foreground">
        {t('planningRappel')}{' '}
        <Lien to={ROUTES.pro.planning} className="font-bold text-primary no-underline hover:underline">
          {t('planningLien')}
        </Lien>
      </p>
    </form>
  )
}
