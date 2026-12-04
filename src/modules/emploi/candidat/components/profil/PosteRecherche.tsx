import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { useDomainesActivite, useVilles } from '@/data/hooks'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { Champ, ListeDeroulante, ListeEtiquettes, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { DisponibiliteEmploi, ModeTravail, PermisCode, ProfilPro, TypeContrat } from '@/shared/types'
import { CONTRATS, DISPONIBILITES, MODES_TRAVAIL } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'
import { aChange } from '@/shared/utils/modifications'

const PERMIS: PermisCode[] = ['A', 'B', 'C', 'D', 'E']
/** Un montant saisi (« 300 000 ») en nombre, ou rien. */
const montant = (v: string) => (v.replace(/\D/g, '') ? Number(v.replace(/\D/g, '')) : undefined)

/**
 * Onglet « 1. Poste recherché » du profil professionnel : un ou plusieurs
 * métiers, domaines (la liste des entreprises) et spécialités, disponibilité, contrats, villes,
 * mode de travail, salaire, permis, à propos ; puis la visibilité.
 * « Enregistrer et continuer » mène à l'onglet 2.
 */
export function PosteRecherche({ compteId, profil }: { compteId: string; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profil' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  // Les domaines actifs, et les siens désactivés depuis (ils restent choisis).
  const actifs = useDomainesActivite()
  const anciens = useCollection('domainesExpertise').filter((d) => profil?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))
  const domaines = [...actifs, ...anciens]
  const villes = useVilles()
  const schema = useMemo(
    () =>
      z
        .object({
          metiers: z.array(z.string()).min(1, t('erreurs.metier')),
          domaines: z.array(z.string()).min(1, t('erreurs.domaine')),
          specialites: z.array(z.string()),
          disponibilite: z.enum(DISPONIBILITES as [DisponibiliteEmploi, ...DisponibiliteEmploi[]]),
          contrats: z.array(z.enum(CONTRATS as [TypeContrat, ...TypeContrat[]])).min(1, t('erreurs.contrats')),
          villes: z.array(z.string()).min(1, t('erreurs.villes')),
          modes: z.array(z.enum(MODES_TRAVAIL as [ModeTravail, ...ModeTravail[]])),
          salaireMin: z.string(),
          salaireMax: z.string(),
          permis: z.array(z.enum(PERMIS as [PermisCode, ...PermisCode[]])),
          apropos: z.string(),
        })
        .refine((v) => !montant(v.salaireMin) || !montant(v.salaireMax) || montant(v.salaireMax)! >= montant(v.salaireMin)!, { path: ['salaireMax'], message: t('erreurs.salaire') }),
    [t],
  )
  type Valeurs = z.infer<typeof schema>
  const depart: Valeurs = {
    metiers: profil?.metiers ?? [],
    domaines: profil?.domaines ?? [],
    specialites: profil?.specialites ?? [],
    disponibilite: profil?.disponibilite ?? 'immediate',
    contrats: profil?.contrats ?? [],
    villes: profil?.villes ?? [],
    modes: profil?.modes ?? [],
    salaireMin: profil?.salaireMin ? String(profil.salaireMin) : '',
    salaireMax: profil?.salaireMax ? String(profil.salaireMax) : '',
    permis: profil?.permis ?? [],
    apropos: profil?.apropos ?? '',
  }
  const { register, handleSubmit, watch, setValue, formState } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  // Un profil déjà enregistré : le bouton reste gris tant que rien n'a changé.
  const change = aChange(watch(), depart)
  const modifie = !profil || change
  const e = formState.errors
  const choix = { shouldDirty: true, shouldValidate: formState.isSubmitted }

  const enregistrer = async (v: Valeurs) => {
    try {
      const { revalide } = await enregistrerProfil(compteId, profil, {
        metiers: v.metiers,
        domaines: v.domaines,
        specialites: v.specialites,
        disponibilite: v.disponibilite,
        contrats: v.contrats,
        villes: v.villes,
        modes: v.modes,
        salaireMin: montant(v.salaireMin),
        salaireMax: montant(v.salaireMax),
        permis: v.permis,
        apropos: v.apropos.trim(),
      })
      toast.success(t('enregistre'), revalide ? { description: t('revalider') } : undefined)
      // Enregistré : l'onglet suivant s'ouvre sans demander confirmation.
      void navigate({ href: ROUTES.profilPro('parcours'), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  return (
    <form noValidate onSubmit={(ev) => void handleSubmit(enregistrer)(ev)} className="flex flex-col gap-3.5">
      <h2 className="text-lg font-bold">{t('poste.titre')}</h2>
      <Champ id="pp-metiers" label={t('poste.metiers')} aide={e.metiers ? undefined : t('poste.metiersAide')} erreur={e.metiers?.message}>
        <ListeEtiquettes id="pp-metiers" valeurs={watch('metiers')} onChange={(v) => setValue('metiers', v, choix)} placeholder={t('poste.metierExemple')} invalide={!!e.metiers} />
      </Champ>
      <Champ id="pp-specialites" label={t('poste.specialites')} facultatif>
        <ListeEtiquettes id="pp-specialites" valeurs={watch('specialites')} onChange={(v) => setValue('specialites', v, choix)} placeholder={t('poste.specialiteExemple')} />
      </Champ>
      <div className="grid gap-3 lg:grid-cols-2">
        <Champ id="pp-domaines" label={t('poste.domaines')} aide={e.domaines ? undefined : t('poste.domaineAide')} erreur={e.domaines?.message}>
          <ListeMultiple id="pp-domaines" valeurs={watch('domaines')} onChange={(v) => setValue('domaines', v, choix)} placeholder={t('poste.domaineChoisir')} invalide={!!e.domaines} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
        </Champ>
        <Champ id="pp-disponibilite" label={t('poste.disponibilite')}>
          <ListeDeroulante
            id="pp-disponibilite"
            valeur={watch('disponibilite')}
            onChange={(v) => setValue('disponibilite', DISPONIBILITES.find((d) => d === v) ?? 'immediate', choix)}
            options={DISPONIBILITES.map((d) => ({ value: d, label: tc(`emploi.disponibilites.${d}`) }))}
          />
        </Champ>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">{t('poste.contrats')}</legend>
        <ToggleGroup type="multiple" variant="outline" value={watch('contrats')} onValueChange={(v) => setValue('contrats', CONTRATS.filter((c) => v.includes(c)), choix)} className="flex-wrap">
          {CONTRATS.map((c) => (
            <ToggleGroupItem key={c} value={c}>
              {tc(`emploi.contrats.${c}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {e.contrats && <p className="text-xs font-semibold text-destructive">{e.contrats.message}</p>}
      </fieldset>
      <div className="grid gap-3 lg:grid-cols-2">
        <Champ id="pp-villes" label={t('poste.villes')} erreur={e.villes?.message}>
          <ListeMultiple id="pp-villes" valeurs={watch('villes')} onChange={(v) => setValue('villes', v, choix)} placeholder={t('poste.villesChoisir')} invalide={!!e.villes} options={villes.map((v) => ({ value: v.nom, label: v.nom }))} />
        </Champ>
        <Champ id="pp-modes" label={t('poste.modes')} facultatif>
          <ListeMultiple
            id="pp-modes"
            valeurs={watch('modes')}
            onChange={(v) => setValue('modes', MODES_TRAVAIL.filter((m) => v.includes(m)), choix)}
            placeholder={tc('formulaire.choisir')}
            options={MODES_TRAVAIL.map((m) => ({ value: m, label: tc(`emploi.modes.${m}`) }))}
          />
        </Champ>
        <Champ id="pp-salaire-min" label={t('poste.salaire')} facultatif aide={t('poste.salaireAide')} erreur={e.salaireMax?.message}>
          <div className="flex items-center gap-2">
            <Input id="pp-salaire-min" inputMode="numeric" aria-label={t('poste.salaireDe')} placeholder={t('poste.salaireDe')} className="min-w-0 flex-1" {...register('salaireMin')} />
            <span className="text-sm text-muted-foreground">{t('poste.salaireA')}</span>
            <Input inputMode="numeric" aria-label={t('poste.salaireA')} aria-invalid={!!e.salaireMax || undefined} className="min-w-0 flex-1" {...register('salaireMax')} />
          </div>
        </Champ>
        <Champ id="pp-permis" label={t('poste.permis')} facultatif>
          <ListeMultiple
            id="pp-permis"
            valeurs={watch('permis')}
            onChange={(v) => setValue('permis', PERMIS.filter((p) => v.includes(p)), choix)}
            placeholder={tc('formulaire.choisir')}
            options={PERMIS.map((p) => ({ value: p, label: p }))}
          />
        </Champ>
      </div>
      <Champ id="pp-apropos" label={t('poste.apropos')} facultatif>
        <Textarea id="pp-apropos" rows={4} maxLength={1000} placeholder={t('poste.aproposExemple')} {...register('apropos')} />
      </Champ>
      <div className="h-px bg-border" />
      <h2 className="text-lg font-bold">{t('poste.visibilite')}</h2>
      <p className="-mt-2 text-sm text-muted-foreground">{t('poste.visibiliteTexte')}</p>
      <PiedFormulaire modifie={change}>
        <Button type="submit" loading={formState.isSubmitting} disabled={!modifie}>
          {t('poste.continuer')}
        </Button>
      </PiedFormulaire>
    </form>
  )
}
