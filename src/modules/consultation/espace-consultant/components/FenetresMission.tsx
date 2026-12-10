import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { ChoixCreneau } from '@/modules/consultation/consultants/components/ChoixCreneau'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Fait } from '@/shared/blocs/Fiche'
import { Champ, ChampTexte, Encadre, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Expert, Mission, ModeIntervention } from '@/shared/types'
import { DUREES_SEANCE, MODES_INTERVENTION } from '@/shared/utils/consultation'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { deposerLivrable, peutTerminer, planifierPointEtape, terminerMission } from '@/shared/utils/missions'
import { creneauxLibres, occupe } from '@/shared/utils/reservations'

/** Déposer un livrable : son titre (un des livrables prévus, ou un autre) et le fichier ; le client le valide ou demande des ajustements. */
export function FenetreDeposer({ m, onFermer }: { m: Mission; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'mission.deposer' })
  const { t: tc } = useTranslation()
  const prevus = m.livrables.filter((l) => !m.livres.some((x) => x.titre === l && x.statut !== 'ajustement'))
  const [titre, setTitre] = useState(prevus[0] ?? '')
  const [fichier, setFichier] = useState<File | null>(null)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreurs = { titre: titre.trim().length < 3 ? t('erreurTitre') : undefined, fichier: !fichier ? t('erreurFichier') : undefined }
  const envoyer = async () => {
    setEssai(true)
    if (erreurs.titre || erreurs.fichier || !fichier) return
    setEnvoi(true)
    try {
      const joint = await joindreFichier(fichier)
      await deposerLivrable(m, titre, { nom: fichier.name, fichierId: joint.id })
      toast.success(t('fait'))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('sousTitre')}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('deposer')}
          </Button>
        </>
      }
    >
      <Champ id="dep-titre" label={t('titreChamp')} requis erreur={essai ? erreurs.titre : undefined}>
        <ChampTexte id="dep-titre" list="dep-prevus" maxLength={120} value={titre} onChange={(e) => setTitre(e.target.value)} aria-invalid={(essai && !!erreurs.titre) || undefined} />
      </Champ>
      <datalist id="dep-prevus">
        {m.livrables.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>
      <div className="flex flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2">
          <BoutonFichier label={fichier ? t('remplacer') : t('choisir')} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" onFichier={(f) => (f.size > TAILLE_MAX_DOCUMENT ? toast.error(t('tropLourd')) : setFichier(f))} />
          {fichier && <b className="text-sm [overflow-wrap:anywhere]">{fichier.name}</b>}
        </span>
        {essai && erreurs.fichier && <p className="text-xs font-semibold text-destructive">{erreurs.fichier}</p>}
      </div>
    </Fenetre>
  )
}

/** Planifier un point d'étape avec le client : compris dans la mission, rien à payer ; il s'ajoute aux deux agendas. */
export function FenetrePlanifier({ m, moi, onFermer }: { m: Mission; moi: Expert; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'mission.planifier' })
  const { t: tc } = useTranslation()
  const { duree: libelleDuree } = useTextesService()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === moi.id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi.id && occupe(r))
  const [maintenant] = useState(() => new Date())
  const [objet, setObjet] = useState(() => t('objetDefaut', { mission: m.titre }))
  const [duree, setDuree] = useState('60')
  const [creneau, setCreneau] = useState<string[]>([])
  const [mode, setMode] = useState<ModeIntervention>('enLigne')
  const [adresse, setAdresse] = useState(moi.adresse ?? '')
  const [message, setMessage] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreurs = { objet: objet.trim().length < 3 ? t('erreurObjet') : undefined, creneau: !creneau[0] ? t('erreurCreneau') : undefined, adresse: mode !== 'enLigne' && adresse.trim().length < 5 ? t('erreurAdresse') : undefined }
  const envoyer = async () => {
    setEssai(true)
    if (erreurs.objet || erreurs.creneau || erreurs.adresse || !creneau[0]) return
    setEnvoi(true)
    try {
      await planifierPointEtape(m, moi, { objet, quand: creneau[0], duree: Number(duree), mode, adresse: mode === 'enLigne' ? undefined : adresse.trim(), message })
      toast.success(t('fait'))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('sousTitre', { client: m.clientNom })}
      pleinEcranMobile
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('envoyer')}
          </Button>
        </>
      }
    >
      <Champ id="pl-objet" label={t('objet')} requis erreur={essai ? erreurs.objet : undefined}>
        <ChampTexte id="pl-objet" maxLength={120} value={objet} onChange={(e) => setObjet(e.target.value)} />
      </Champ>
      <div className="flex flex-col gap-2">
        <b className="text-sm text-foreground">
          {t('creneau')} <span className="text-destructive">*</span>
        </b>
        <ChoixCreneau creneaux={creneauxLibres(dispo, rendezVous, Number(duree), maintenant)} valeur={creneau} onChange={setCreneau} invalide={essai && !!erreurs.creneau} />
        {essai && erreurs.creneau && <p className="text-xs font-semibold text-destructive">{erreurs.creneau}</p>}
      </div>
      <Champ id="pl-duree" label={t('duree')} requis>
        <ListeDeroulante id="pl-duree" valeur={duree} onChange={setDuree} options={DUREES_SEANCE.map((d) => ({ value: String(d), label: libelleDuree(d) }))} grand />
      </Champ>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-foreground">{t('mode')}</legend>
        <RadioGroup value={mode} onValueChange={(v) => setMode(v as ModeIntervention)} aria-label={t('mode')} className="grid gap-2.5 sm:grid-cols-3">
          {MODES_INTERVENTION.map((x) => (
            <RadioGroupCard key={x} value={x} className="px-3.5 py-3">
              <b className="text-sm">{tc(`consultation.modesCourts.${x}`)}</b>
            </RadioGroupCard>
          ))}
        </RadioGroup>
      </fieldset>
      {mode !== 'enLigne' && (
        <Champ id="pl-adresse" label={t('adresse')} requis erreur={essai ? erreurs.adresse : undefined}>
          <ChampTexte id="pl-adresse" maxLength={200} value={adresse} onChange={(e) => setAdresse(e.target.value)} />
        </Champ>
      )}
      <Champ id="pl-message" label={t('message')} facultatif>
        <Textarea id="pl-message" rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Champ>
      <Encadre ton="info">{t('info')}</Encadre>
    </Fenetre>
  )
}

/** Marquer la mission terminée : possible quand toutes les étapes sont payées et tous les livrables validés ; le client confirme, puis évalue. */
export function FenetreTerminer({ m, onFermer }: { m: Mission; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'mission.terminer' })
  const { t: tc } = useTranslation()
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const possible = peutTerminer(m)
  const payees = m.etapes.filter((e) => e.paiementId).length
  const valides = m.livres.filter((l) => l.statut === 'valide').length
  const envoyer = async () => {
    setEnvoi(true)
    try {
      await terminerMission(m, message)
      toast.success(t('fait'))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('sousTitre', { client: m.clientNom })}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} disabled={!possible} onClick={() => void envoyer()}>
            {t('envoyer')}
          </Button>
        </>
      }
    >
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Fait libelle={t('etapes')} valeur={t('sur', { n: payees, total: m.etapes.length })} />
        <Fait libelle={t('livrables')} valeur={t('sur', { n: valides, total: m.livres.length })} />
      </div>
      {!possible && <Encadre ton="attention">{m.livres.length === 0 ? t('aucunLivrable') : payees < m.etapes.length ? t('etapesManquantes') : t('livrablesManquants')}</Encadre>}
      <Champ id="fin-message" label={t('message')} facultatif>
        <Textarea id="fin-message" rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} disabled={!possible} />
      </Champ>
    </Fenetre>
  )
}
