import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import { Input } from '@/shared/shadcn/input'
import { Switch } from '@/shared/shadcn/switch'
import { Textarea } from '@/shared/shadcn/textarea'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { num } from '@/shared/utils/format'
import type { Etablissement } from '@/shared/types'
import { BoutonFichier, CartePro, LigneReglage } from '@/modules/ecole/espace-pro/components/BlocsPro'
import { changerMediaPresentation } from '@/modules/ecole/espace-pro/proFichiers'
import { Button } from '@/shared/shadcn/button'
import type { ProfilForm } from '@/modules/ecole/espace-pro/proData'
import { usePrincipalesFilieres } from '@/modules/ecole/etablissements/hooks/usePrincipalesFilieres'

const TYPES = [
  { value: 'IPES', cle: 'ipes' },
  { value: 'CFP', cle: 'cfp' },
  { value: 'Autre', cle: 'autre' },
] as const

/** Les années proposées pour la création de l'établissement : de cette année à 1950. */
const ANNEES = Array.from({ length: new Date().getFullYear() - 1949 }, (_, i) => String(new Date().getFullYear() - i))

/** Profil › Informations générales : nom, sigle, type, année, présentation ; statut et visibilité ; chiffres clés (calculés). */
export function InfosGenerales({ form, ecole, nbFormations }: { form: ProfilForm; ecole: Etablissement; nbFormations: number }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.general' })
  const id = useId()
  const description = form.texte('description', ecole.description)
  const publie = form.oui('publie', true)
  const filieres = usePrincipalesFilieres(ecole.id).length
  const messages = { ok: t('media.ajoute'), retire: t('media.retire'), tropLourd: t('media.tropLourd') }
  const atouts = [0, 1, 2].map((i) => form.texte(`atout${i + 1}`, ecole.atouts?.[i] ?? ''))
  return (
    <>
      <CartePro titre={t('titre')}>
        <div className="grid gap-3.5 lg:grid-cols-2">
          <Champ id={`${id}-nom`} label={t('nom')} requis erreur={form.erreur('nom')}>
            <Input id={`${id}-nom`} value={form.texte('nom', ecole.nom)} onChange={(e) => form.changer('nom', e.target.value)} aria-invalid={!!form.erreur('nom') || undefined} />
          </Champ>
          <Champ id={`${id}-sigle`} label={t('sigle')}>
            <Input id={`${id}-sigle`} value={form.texte('sigle', ecole.sigle)} onChange={(e) => form.changer('sigle', e.target.value)} />
          </Champ>
          <Champ id={`${id}-type`} label={t('type')} requis>
            <ListeDeroulante id={`${id}-type`} valeur={form.texte('type', ecole.type)} onChange={(v) => form.changer('type', v)} options={TYPES.map((x) => ({ value: x.value, label: t(`types.${x.cle}`) }))} />
          </Champ>
          <Champ id={`${id}-annee`} label={t('annee')}>
            <ListeDeroulante id={`${id}-annee`} valeur={form.texte('anneeCreation', ecole.anneeCreation ?? '')} onChange={(v) => form.changer('anneeCreation', v)} placeholder={t('choisirAnnee')} options={ANNEES.map((a) => ({ value: a, label: a }))} />
          </Champ>
        </div>
        <Champ id={`${id}-desc`} label={t('presentation')} erreur={form.erreur('description')}>
          <Textarea id={`${id}-desc`} rows={4} maxLength={300} value={description} onChange={(e) => form.changer('description', e.target.value)} />
          <span className="text-right text-xs font-medium text-muted-foreground">{t('caracteres', { n: description.length, max: 300 })}</span>
        </Champ>
        <Champ id={`${id}-media`} label={t('media.titre')} facultatif aide={t('media.aide')}>
          <div className="flex flex-wrap items-center gap-3.5">
            {ecole.mediaPresentation ? (
              ecole.mediaPresentation.video ? (
                <video src={ecole.mediaPresentation.src} muted controls className="h-[120px] w-[180px] shrink-0 rounded-md bg-foreground object-cover" />
              ) : (
                <img src={ecole.mediaPresentation.src} alt={t('media.alt')} className="h-[120px] w-[180px] shrink-0 rounded-md object-cover" />
              )
            ) : (
              <span className="grid h-[120px] w-[180px] shrink-0 place-items-center rounded-md border-2 border-dashed border-border-strong text-xs font-medium text-muted-foreground">{t('media.aucun')}</span>
            )}
            <span className="flex flex-wrap gap-2">
              <BoutonFichier label={ecole.mediaPresentation ? t('media.remplacer') : t('media.choisir')} accept="image/png,image/jpeg,video/mp4" onFichier={(f) => void changerMediaPresentation(ecole.id, f, messages)} />
              {ecole.mediaPresentation && (
                <Button variant="ghost" size="sm" className="h-[34px] text-destructive hover:text-destructive" onClick={() => void changerMediaPresentation(ecole.id, null, messages)}>
                  {t('media.retirer')}
                </Button>
              )}
            </span>
          </div>
        </Champ>
        <Champ id={`${id}-atout1`} label={t('atouts.titre')} facultatif aide={t('atouts.aide')}>
          <div className="flex flex-col gap-2">
            {atouts.map((a, i) => (
              <Input
                key={i}
                id={`${id}-atout${i + 1}`}
                value={a}
                maxLength={60}
                aria-label={t('atouts.aria', { n: i + 1 })}
                placeholder={t('atouts.exemple')}
                onChange={(e) => form.changer(`atout${i + 1}`, e.target.value)}
              />
            ))}
          </div>
        </Champ>
      </CartePro>
      <CartePro titre={t('statut.titre')}>
        <div>
          <LigneReglage titre={t('statut.verifie')} aide={t('statut.verifieAide')}>
            <Badge variant="green">{t('statut.conforme')}</Badge>
          </LigneReglage>
          <LigneReglage id={`${id}-publier`} titre={t('statut.publier')} aide={t('statut.publierAide')}>
            <Switch checked={publie} onCheckedChange={(v) => form.changer('publie', v)} aria-labelledby={`${id}-publier`} />
          </LigneReglage>
        </div>
      </CartePro>
      <CartePro titre={t('chiffres.titre')}>
        <div className="grid gap-3.5 lg:grid-cols-2">
          {[
            [t('chiffres.formations'), nbFormations],
            [t('chiffres.filieres'), filieres],
          ].map(([nom, n]) => (
            <div key={nom} className="flex flex-col gap-0.5 rounded-md bg-muted px-3.5 py-3">
              <span className="text-xs font-medium text-muted-foreground">{nom}</span>
              <b className="text-2xl font-extrabold text-foreground">{num(Number(n))}</b>
            </div>
          ))}
        </div>
        <span className="text-xs font-medium text-muted-foreground">{t('chiffres.aide')}</span>
      </CartePro>
    </>
  )
}
