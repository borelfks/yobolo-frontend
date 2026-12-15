import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { data } from '@/data'
import { useDecoupage } from '@/data/hooks'
import { Input } from '@/shared/shadcn/input'
import { CarteLieu } from '@/shared/blocs/CarteLieu'
import { Champ, ChampTelephone, CaseACocher } from '@/shared/blocs/Formulaire'
import { ListeTelephones } from '@/shared/blocs/ListeTelephones'
import { PositionCarte } from '@/shared/blocs/PositionCarte'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { villeDuLieu } from '@/shared/utils/geographie'
import { numeroValide } from '@/shared/utils/telephone'
import type { Etablissement, Lieu } from '@/shared/types'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { lireAtouts, sansIndicatif, type ProfilForm } from '@/modules/ecole/espace-pro/proData'

/**
 * Profil › Coordonnées, dans la même forme que celles d'une entreprise
 * (demande du 2026-12-15) : les contacts (téléphone principal et WhatsApp,
 * e-mail, site web), les autres numéros (« Ajouter un numéro »), le lieu et
 * l'adresse ; puis « Sur la carte » : la carte et la position exacte.
 */
export function Coordonnees({ form, ecole }: { form: ProfilForm; ecole: Etablissement }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.coordonnees' })
  const { arrondissements } = useDecoupage()
  const id = useId()
  const lieu: Lieu = {
    region: form.texte('region', ecole.region),
    departement: form.texte('departement', ecole.departement ?? ''),
    arrondissement: form.texte('arrondissement', ecole.arrondissement ?? ''),
    quartier: form.texte('quartier', ecole.quartier),
  }
  const changerLieu = (l: Lieu) => {
    for (const cle of ['region', 'departement', 'arrondissement', 'quartier'] as const) form.changer(cle, l[cle])
    const ville = villeDuLieu(l, arrondissements)
    if (ville) form.changer('ville', ville)
  }
  // Les autres numéros sont gardés dans le formulaire comme une liste (texte JSON), sans l'indicatif.
  const autres = lireAtouts(form.texte('autresTelephones', JSON.stringify((ecole.autresTelephones ?? []).map(sansIndicatif))))
  const erreurAutres = form.erreur('autresTelephones')
  const champ = (cle: string, defaut: string) => ({ value: form.texte(cle, defaut), onChange: (e: { target: { value: string } }) => form.changer(cle, e.target.value) })
  return (
    <>
      <CartePro titre={t('titre')}>
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <Champ id={`${id}-tel`} label={t('telephone')} requis erreur={form.erreur('telephone')}>
            <ChampTelephone taille="md" id={`${id}-tel`} value={sansIndicatif(form.texte('telephone', ecole.telephone))} onChange={(e) => form.changer('telephone', e.target.value)} aria-invalid={!!form.erreur('telephone') || undefined} />
            <CaseACocher label={t('whatsapp')} checked={form.oui('whatsapp', true)} onCheckedChange={(v) => form.changer('whatsapp', v === true)} className="mt-1 text-meta" />
          </Champ>
          <Champ id={`${id}-email`} label={t('email')} requis erreur={form.erreur('email')}>
            <Input id={`${id}-email`} type="email" {...champ('email', ecole.email)} aria-invalid={!!form.erreur('email') || undefined} />
          </Champ>
          <Champ id={`${id}-site`} label={t('site')} facultatif>
            <Input id={`${id}-site`} placeholder={t('siteExemple')} {...champ('siteWeb', ecole.siteWeb ?? '')} />
          </Champ>
        </div>
        {/* Plusieurs numéros : le bloc commun à l'école et à l'entreprise. */}
        <ListeTelephones id={`${id}-autres`} valeurs={autres} onChange={(v) => form.changer('autresTelephones', JSON.stringify(v))} erreurs={autres.map((n) => (erreurAutres && n.trim() && !numeroValide(n) ? erreurAutres : undefined))} />
        <ChampsLieu titre={t('lieu')} aide={t('lieuAide')} valeur={lieu} onChange={changerLieu} erreurs={{ quartier: form.erreur('quartier') }} />
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <Champ id={`${id}-adresse`} label={t('adresse')}>
            <Input id={`${id}-adresse`} {...champ('adresse', ecole.adresse ?? '')} />
          </Champ>
          <Champ id={`${id}-lieudit`} label={t('lieuDit')} facultatif>
            <Input id={`${id}-lieudit`} {...champ('lieuDit', ecole.lieuDit ?? '')} />
          </Champ>
        </div>
      </CartePro>
      {/* La carte, comme pour une entreprise : la position exacte (ma position actuelle ou un lien Google Maps), sinon le quartier. */}
      <CartePro titre={t('carte')}>
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <CarteLieu quartier={ecole.quartier} ville={ecole.ville} position={ecole.position} lieu={`${ecole.sigle || ecole.nom}, ${ecole.quartier}, ${ecole.ville}`} />
          <PositionCarte genre="ecole" position={ecole.position} quartier={ecole.quartier} onEnregistrer={(position) => data.update('etablissements', ecole.id, { position })} />
        </div>
      </CartePro>
    </>
  )
}
