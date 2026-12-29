import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { data, useCollection } from '@/data'
import { BadgeVerification } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { CartePro, LigneReglage } from '@/shared/blocs/BlocsPro'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ChampTexte, ListeDeroulante, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { DocumentConsultant, Expert } from '@/shared/types'
import { CLE_STATUT_CONSULTANT, statutConsultant, TON_CONSULTANT, TYPES_DOCUMENT } from '@/shared/utils/consultation'
import { joindreFichier, TAILLE_MAX_DOCUMENT, tailleFichier } from '@/shared/utils/fichiers'
import { allerALErreur } from '@/shared/utils/erreurs'

const ANNEE = new Date().getFullYear()
const ANNEES = Array.from({ length: 50 }, (_, i) => String(ANNEE - i))

/**
 * Mon profil › Documents (vus par YIBOLO seulement) : ceux fournis à
 * l'inscription, vérifiés avec son profil, puis ceux ajoutés depuis, chacun
 * vérifié par YIBOLO (« Ajouter un document »).
 */
export function DocumentsProfil({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.documents' })
  const { t: tc } = useTranslation()
  const ajoutes = useCollection('documentsConsultant')
    .filter((d) => d.expertId === moi.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const [ajout, setAjout] = useState(false)
  const statut = statutConsultant(moi)
  const badge = <Badge variant={TON_CONSULTANT[statut]}>{t(`statutInscription.${CLE_STATUT_CONSULTANT[statut]}`)}</Badge>
  const inscription = [
    ...(moi.pieceType && moi.pieceNumero ? [{ id: 'piece', titre: tc(`consultation.pieces.${moi.pieceType}`), aide: t('piece', { type: tc(`consultation.pieces.${moi.pieceType}`), numero: moi.pieceNumero }) }] : []),
    ...(moi.cvFichierId ? [{ id: 'cv', titre: t('cv'), aide: '' }] : []),
    ...(moi.diplomes ?? []).map((d, i) => ({ id: `diplome-${i}`, titre: d.intitule, aide: [d.organisme, d.annee].filter(Boolean).join(' · ') })),
    ...(moi.attestationFichierId ? [{ id: 'attestation', titre: t('attestation'), aide: '' }] : []),
    ...(moi.niu ? [{ id: 'niu', titre: t('niu', { niu: moi.niu }), aide: '' }] : []),
  ]
  return (
    <CartePro
      titre={t('titre')}
      description={t('description')}
      action={
        <Button size="md" onClick={() => setAjout(true)}>
          <Plus aria-hidden /> {t('ajouter')}
        </Button>
      }
    >
      {inscription.length > 0 && (
        <section className="flex flex-col">
          <h3 className="border-t border-border pt-3 text-meta font-bold tracking-wide text-muted-foreground uppercase">{t('inscription')}</h3>
          {inscription.map((d) => (
            <LigneReglage key={d.id} titre={d.titre} aide={d.aide || undefined}>
              {badge}
            </LigneReglage>
          ))}
        </section>
      )}
      {ajoutes.length > 0 && (
        <section className="flex flex-col">
          <h3 className="border-t border-border pt-3 text-meta font-bold tracking-wide text-muted-foreground uppercase">{t('ajoutes')}</h3>
          {ajoutes.map((d) => (
            <LigneReglage key={d.id} titre={d.intitule} aide={[tc(`consultation.typesDocument.${d.type}`), d.organisme, d.annee, d.statut === 'Refusée' && d.motif ? t('motif', { motif: d.motif }) : ''].filter(Boolean).join(' · ')}>
              <BadgeVerification statut={d.statut} />
            </LigneReglage>
          ))}
        </section>
      )}
      {ajout && <FenetreDocument expertId={moi.id} onFermer={() => setAjout(false)} />}
    </CartePro>
  )
}

/** « Ajouter un document » : type, intitulé, organisme, année et le fichier ; envoyé à YIBOLO, qui le vérifie. */
function FenetreDocument({ expertId, onFermer }: { expertId: string; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.documents' })
  const { t: tc } = useTranslation()
  const schema = useMemo(
    () =>
      z.object({
        type: z.enum(TYPES_DOCUMENT),
        intitule: z.string().trim().min(3, t('erreurs.intitule')),
        organisme: z.string().trim().min(2, t('erreurs.organisme')),
        annee: z.string().min(4, t('erreurs.annee')),
        fichier: z.custom<File | null>((f) => f instanceof File, t('erreurs.fichier')).refine((f) => !f || f.size <= TAILLE_MAX_DOCUMENT, t('erreurs.tropLourd')),
      }),
    [t],
  )
  const { register, handleSubmit, watch, setValue, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { type: 'diplome' as DocumentConsultant['type'], intitule: '', organisme: '', annee: '', fichier: null as File | null } })
  const e = formState.errors
  const v = watch()
  const valider = formState.isSubmitted
  const envoyer = handleSubmit(async (x) => {
    if (!x.fichier) return
    try {
      const joint = await joindreFichier(x.fichier)
      await data.create('documentsConsultant', { expertId, type: x.type, intitule: x.intitule.trim(), organisme: x.organisme.trim(), annee: x.annee, fichier: { nom: x.fichier.name, fichierId: joint.id }, statut: 'En attente', le: new Date().toISOString() }, 'doc')
      toast.success(t('envoye'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }, () => allerALErreur())
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('fenetre.titre')}
      sousTitre={t('fenetre.sousTitre')}
      pied={
        <>
          <Button variant="secondary" onClick={onFermer}>
            {t('fenetre.annuler')}
          </Button>
          <Button onClick={() => void envoyer()} loading={formState.isSubmitting}>
            {t('fenetre.envoyer')}
          </Button>
        </>
      }
    >
      <form noValidate onSubmit={(ev) => void envoyer(ev)} className="flex flex-col gap-4">
        <Champ id="doc-type" label={t('fenetre.type')} requis>
          <ListeDeroulante id="doc-type" valeur={v.type} onChange={(x) => setValue('type', x as DocumentConsultant['type'])} options={TYPES_DOCUMENT.map((x) => ({ value: x, label: tc(`consultation.typesDocument.${x}`) }))} grand />
        </Champ>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
          <Champ id="doc-intitule" label={t('fenetre.intitule')} requis erreur={e.intitule?.message}>
            <ChampTexte id="doc-intitule" maxLength={140} placeholder={t('fenetre.intituleExemple')} aria-invalid={!!e.intitule || undefined} {...register('intitule')} />
          </Champ>
          <Champ id="doc-annee" label={t('fenetre.annee')} requis erreur={e.annee?.message}>
            <ListeDeroulante id="doc-annee" valeur={v.annee} onChange={(x) => setValue('annee', x, { shouldValidate: valider })} options={ANNEES.map((a) => ({ value: a, label: a }))} placeholder="—" invalide={!!e.annee} grand />
          </Champ>
        </div>
        <Champ id="doc-organisme" label={t('fenetre.organisme')} requis erreur={e.organisme?.message}>
          <ChampTexte id="doc-organisme" maxLength={120} aria-invalid={!!e.organisme || undefined} {...register('organisme')} />
        </Champ>
        <PieceAJoindre titre={t('fenetre.fichier')} aide={t('fenetre.formats')} nomFichier={v.fichier ? `${v.fichier.name} · ${tailleFichier(v.fichier.size)}` : undefined} erreur={e.fichier?.message} onFichier={(f) => setValue('fichier', f, { shouldValidate: true })} />
      </form>
    </Fenetre>
  )
}
