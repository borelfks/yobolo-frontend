import { useRef, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useMonEcole, useSession } from '@/modules/compte/auth/hooks/useSession'
import { chiffresDuNumero, formaterNumero, numeroPropre, numeroValide } from '@/shared/utils/telephone'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { ecoleUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { data } from '@/data'
import { useParametres } from '@/data/hooks'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { Agrement, type ControleAccords } from '@/modules/ecole/espace-pro/components/profil/Agrement'
import { BanniereProfil } from '@/modules/ecole/espace-pro/components/profil/BanniereProfil'
import { Coordonnees } from '@/modules/ecole/espace-pro/components/profil/Coordonnees'
import { InfosGenerales } from '@/modules/ecole/espace-pro/components/profil/InfosGenerales'
import { Medias } from '@/modules/ecole/espace-pro/components/profil/Medias'
import { ModaleSiteWeb } from '@/shared/blocs/ModaleSiteWeb'
import { useProposerSiteWeb } from '@/shared/hooks/useProposerSiteWeb'
import { useFormationsEcole } from '@/modules/ecole/espace-pro/hooks/useFormationsEcole'
import { lireAtouts, patchEtablissement, prefixer, sousCles, type ProfilForm, type Valeurs } from '@/modules/ecole/espace-pro/proData'
import { PiedFormulaire } from '@/shared/blocs/Formulaire'

const ONGLETS = ['', 'coordonnees', 'agrement', 'medias'] as const
type Onglet = (typeof ONGLETS)[number]
const CLES_ONGLETS = { '': 'general', coordonnees: 'coordonnees', agrement: 'agrement', medias: 'medias' } as const
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Profil de l'établissement (canevas 3.1 à 3.4) : en-tête avec bannière, quatre onglets, « Enregistrer les modifications ». */
export function Profil() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} onglets />}>
      <ProfilEcole />
    </ChargementDonnees>
  )
}

function ProfilEcole() {
  const { t } = useTranslation('pro', { keyPrefix: 'profil' })
  const { t: tp } = useTranslation('pro')
  const { tab = '' } = useParams({ strict: false })
  const onglet: Onglet = ONGLETS.find((o) => o === tab) ?? ''
  const { ecole } = useMonEcole()
  const { account } = useSession()
  const { lignes } = useFormationsEcole()
  const reglages = useParametres(ecole.id)
  const site = useProposerSiteWeb(account?.id)
  const enregistres = sousCles('profil', reglages)
  const [saisie, setSaisie] = useState<Valeurs>({})
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [enCours, setEnCours] = useState(false)
  const accordsRef = useRef<ControleAccords>(null)
  const [accordsModifies, setAccordsModifies] = useState(false)

  const lire = (cle: string) => saisie[cle] ?? enregistres[cle]
  const form: ProfilForm = {
    texte: (cle, defaut) => {
      const v = lire(cle)
      return typeof v === 'string' ? v : defaut
    },
    oui: (cle, defaut) => {
      const v = lire(cle)
      return typeof v === 'boolean' ? v : defaut
    },
    changer: (cle, v) => setSaisie((s) => ({ ...s, [cle]: v })),
    enregistre: (cle, defaut) => {
      const v = enregistres[cle]
      return typeof v === 'string' ? v : defaut
    },
    erreur: (cle) => erreurs[cle],
  }

  /** Les champs obligatoires du profil ; les messages disent comment corriger. */
  const verifier = () => {
    const e: Record<string, string> = {}
    // Un champ se vérifie sur son onglet, ou dès qu'il a été modifié.
    const aVerifier = (champ: string, sur: Onglet) => onglet === sur || champ in saisie
    if (aVerifier('nom', '') && !form.texte('nom', ecole.nom).trim()) e.nom = t('erreurs.nom')
    if (aVerifier('telephone', 'coordonnees') && !numeroValide(form.texte('telephone', ecole.telephone))) e.telephone = t('erreurs.telephone')
    if (aVerifier('autresTelephones', 'coordonnees') && lireAtouts(form.texte('autresTelephones', '[]')).some((n) => n.trim() && !numeroValide(n))) e.autresTelephones = t('erreurs.telephone')
    if (aVerifier('email', 'coordonnees') && !EMAIL.test(form.texte('email', ecole.email).trim())) e.email = t('erreurs.email')
    if (aVerifier('niu', 'agrement') && !form.texte('niu', ecole.niu ?? '').trim()) e.niu = t('erreurs.niu')
    setErreurs(e)
    return e
  }

  // Un nouveau numéro principal : le code envoyé dessus le confirme avant l'enregistrement (2026-12-28).
  const [aConfirmer, setAConfirmer] = useState<string | undefined>()
  const enregistrer = async () => {
    const e = verifier()
    if (Object.keys(e).length > 0) return void toast.error(t('erreurs.corriger'))
    const nouveau = saisie.telephone
    if (typeof nouveau === 'string' && chiffresDuNumero(nouveau) !== chiffresDuNumero(ecole.telephone)) return setAConfirmer(formaterNumero(nouveau))
    await sauver()
  }
  // Enregistrer : réglages `profil.*` et fiche publique (champs du type Etablissement), puis les accords de l'onglet Agrément.
  const sauver = async () => {
    setEnCours(true)
    try {
      if (accordsRef.current && !(await accordsRef.current.enregistrer())) return
      const valeurs: Valeurs = { ...enregistres, ...saisie }
      for (const cle of ['telephone'] as const) if (typeof valeurs[cle] === 'string' && valeurs[cle]) valeurs[cle] = numeroPropre(valeurs[cle] as string)
      await data.put('parametres', { id: ecole.id, valeurs: { ...reglages, ...prefixer('profil', valeurs) } })
      const patch = patchEtablissement(valeurs)
      if (Object.keys(patch).length > 0) await data.update('etablissements', ecole.id, patch)
      setSaisie({})
      toast.success(tp('commun.enregistre'))
      // Sans site web : « Vous n’avez pas encore de site web ? », une fois par visite, jamais après une demande.
      site.proposer(typeof valeurs.siteWeb === 'string' ? valeurs.siteWeb : ecole.siteWeb)
    } finally {
      setEnCours(false)
    }
  }
  const annuler = () => {
    setSaisie({})
    setErreurs({})
    accordsRef.current?.annuler()
    toast(tp('commun.annule'))
  }

  // « Enregistrer » et « Annuler » restent gris tant que rien n'a changé.
  // Un champ jamais réglé part de la fiche de l'établissement (même nom) ; un numéro se compare en chiffres.
  const base = (cle: string) => {
    if (cle in enregistres) return enregistres[cle]
    const v = (ecole as unknown as Record<string, unknown>)[cle]
    return Array.isArray(v) ? JSON.stringify(v) : v
  }
  const forme = (cle: string, v: unknown) => (typeof v === 'string' && cle.startsWith('telephone') && numeroValide(v) ? numeroPropre(v) : (v ?? ''))
  const modifie = Object.entries(saisie).some(([k, v]) => forme(k, v) !== forme(k, base(k))) || (onglet === 'agrement' && accordsModifies)
  const cle = CLES_ONGLETS[onglet]
  // Une auto-école a le titre de son menu : « Profil de l’auto-école ».
  const autoEcole = ecole.type === 'Auto-école'
  // Un centre linguistique : « Profil du centre linguistique ».
  const centre = ecole.type === 'Centre linguistique'
  const titre = t(autoEcole ? 'titreAutoEcole' : centre ? 'titreCentre' : 'titre')
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        haut={<BanniereProfil ecole={ecole} />}
        miettes={[{ label: titre, to: ROUTES.pro.profile() }, ...(onglet ? [{ label: t(`onglets.${cle}`) }] : [])]}
        titre={titre}
        sousTitre={t(autoEcole ? 'sousTitreAutoEcole' : centre ? 'sousTitreCentre' : 'sousTitre')}
        actions={
          <Button asChild variant="secondary">
            <Lien to={ecoleUrl(ecole)}>{tp('commun.voirPagePublique')}</Lien>
          </Button>
        }
        onglets={ONGLETS.map((o) => ({ label: t(`onglets.${CLES_ONGLETS[o]}`), to: ROUTES.pro.profile(o || undefined) }))}
      />
      {onglet === '' && <InfosGenerales form={form} ecole={ecole} nbFormations={lignes.length} />}
      {onglet === 'coordonnees' && <Coordonnees form={form} ecole={ecole} />}
      {onglet === 'agrement' && <Agrement ref={accordsRef} niu={form.texte('niu', ecole.niu ?? '')} changerNiu={(v) => form.changer('niu', v)} erreurNiu={form.erreur('niu')} onModifie={setAccordsModifies} />}
      {onglet === 'medias' && <Medias ecole={ecole} />}
      {onglet !== 'medias' && (
        <PiedFormulaire modifie={modifie} garderSur={onglet === 'agrement' && accordsModifies ? undefined : ROUTES.pro.profile()}>
          <Button variant="outline" disabled={!modifie} onClick={annuler}>
            {tp('commun.annuler')}
          </Button>
          <Button loading={enCours} disabled={!modifie} onClick={() => void enregistrer()}>
            {tp('commun.enregistrerModifications')}
          </Button>
        </PiedFormulaire>
      )}
      <ConfirmerNumero
        telephone={aConfirmer}
        onFermer={() => setAConfirmer(undefined)}
        onVerifie={async () => {
          await sauver()
          setAConfirmer(undefined)
        }}
      />
      <ModaleSiteWeb compteId={account?.id} open={site.ouverte} onClose={site.fermer} />
    </div>
  )
}
