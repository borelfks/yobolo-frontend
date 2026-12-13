import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { FenetrePaiement } from '@/modules/consultation/consultants/components/mes/BlocsRendezVous'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Fait } from '@/shared/blocs/Fiche'
import { CaseACocher, Champ, ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { EtapeMission, LivrableMission, Mission } from '@/shared/types'
import { telecharger } from '@/shared/utils/fichiers'
import { allerALErreur } from '@/shared/utils/erreurs'
import { fcfa } from '@/shared/utils/format'
import { accepterMission, confirmerFin, deciderLivrable, demanderModification, payerEtapeMission, refuserMission, totalMission } from '@/shared/utils/missions'

/** Les points qu'un client peut demander de modifier (canevas, page 8). */
const POINTS = ['tarif', 'delai', 'contenu', 'autre'] as const
/** Les motifs d'un refus de proposition. */
const MOTIFS = ['budget', 'delai', 'besoin', 'comparer', 'autre'] as const

/** Accepter la proposition (elle tient lieu de convention) et payer l'étape 1. */
export function FenetreAccepterMission({ m, onFermer }: { m: Mission; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.accepter' })
  const e = m.etapes[0]!
  return (
    <FenetrePaiement
      titre={t('titre')}
      sousTitre={t('sousTitre', { montant: fcfa(e.montant) })}
      montant={e.montant}
      libelleBouton={t('bouton', { montant: fcfa(e.montant) })}
      accord={t('accord')}
      ouverte
      onFermer={onFermer}
      details={
        <div className="grid gap-2.5 sm:grid-cols-3">
          <Fait libelle={t('total')} valeur={fcfa(totalMission(m))} />
          <Fait libelle={t('maintenant')} valeur={fcfa(e.montant)} />
          <Fait libelle={t('ensuite')} valeur={t('etapes', { count: m.etapes.length - 1 })} />
        </div>
      }
      onPayer={async (moyen, numero) => {
        await accepterMission(m, moyen, numero)
        toast.success(t('fait'))
      }}
    />
  )
}

/** Payer l'étape suivante d'une mission en cours. */
export function FenetrePayerEtape({ m, e, onFermer }: { m: Mission; e: EtapeMission; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.payer' })
  return (
    <FenetrePaiement
      titre={t('titre')}
      sousTitre={`${m.titre} · ${e.titre}`}
      montant={e.montant}
      ouverte
      onFermer={onFermer}
      onPayer={async (moyen, numero) => {
        await payerEtapeMission(m, e, moyen, numero)
        toast.success(t('fait'))
      }}
    />
  )
}

/** Demander une modification : ce qu'il faut changer (à cocher), le détail, la date souhaitée. */
export function FenetreModifierMission({ m, onFermer }: { m: Mission; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.modifier' })
  const { t: tc } = useTranslation()
  const [points, setPoints] = useState<string[]>([])
  const [detail, setDetail] = useState('')
  const [souhaitee, setSouhaitee] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreurs = { points: points.length === 0 ? t('erreurPoints') : undefined, detail: detail.trim().length < 10 ? t('erreurDetail') : undefined }
  const envoyer = async () => {
    setEssai(true)
    if (erreurs.points || erreurs.detail) return
    setEnvoi(true)
    try {
      await demanderModification(m, points.map((p) => t(`points.${p as (typeof POINTS)[number]}`)), detail, souhaitee)
      toast.success(t('fait'))
      onFermer()
    } catch (err) {
      console.error(err)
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
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-foreground">
          {t('points.titre')} <span className="text-destructive">*</span>
        </legend>
        {POINTS.map((p) => (
          <CaseACocher key={p} label={t(`points.${p}`)} checked={points.includes(p)} onCheckedChange={(v) => setPoints(v === true ? [...points, p] : points.filter((x) => x !== p))} />
        ))}
        {essai && erreurs.points && <p className="text-xs font-semibold text-destructive">{erreurs.points}</p>}
      </fieldset>
      <Champ id="mod-detail" label={t('detail')} requis erreur={essai ? erreurs.detail : undefined}>
        <Textarea id="mod-detail" rows={4} maxLength={1000} value={detail} onChange={(e) => setDetail(e.target.value)} aria-invalid={(essai && !!erreurs.detail) || undefined} />
      </Champ>
      <Champ id="mod-date" label={t('date')} facultatif>
        <ChampTexte id="mod-date" type="date" value={souhaitee} onChange={(e) => setSouhaitee(e.target.value)} />
      </Champ>
    </Fenetre>
  )
}

/** Refuser la proposition : un motif à choisir (et sa précision) ; la demande est close. */
export function FenetreRefuserMission({ m, onFermer }: { m: Mission; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.refuser' })
  const { t: tc } = useTranslation()
  const [motif, setMotif] = useState<string>('')
  const [detail, setDetail] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreur = !motif ? t('erreurMotif') : motif === 'autre' && detail.trim().length < 5 ? t('erreurDetail') : undefined
  const envoyer = async () => {
    setEssai(true)
    if (erreur) return
    setEnvoi(true)
    try {
      await refuserMission(m, t(`motifs.${motif as (typeof MOTIFS)[number]}`), detail)
      toast(t('fait'))
      onFermer()
    } catch (err) {
      console.error(err)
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
            {t('retour')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void envoyer()}>
            {t('confirmer')}
          </Button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-foreground">
          {t('motif')} <span className="text-destructive">*</span>
        </legend>
        <RadioGroup value={motif} onValueChange={setMotif} aria-label={t('motif')} className="flex flex-col gap-2">
          {MOTIFS.map((x) => (
            <RadioGroupOption key={x} value={x}>
              {t(`motifs.${x}`)}
            </RadioGroupOption>
          ))}
        </RadioGroup>
      </fieldset>
      <Champ id="ref-detail" label={t('detail')} facultatif={motif !== 'autre'} requis={motif === 'autre'} erreur={essai ? erreur : undefined}>
        <Textarea id="ref-detail" rows={3} maxLength={500} value={detail} onChange={(e) => setDetail(e.target.value)} />
      </Champ>
    </Fenetre>
  )
}

/** Examiner un livrable : l'ouvrir, puis le valider ou demander des ajustements (motif). */
export function FenetreExaminer({ m, l, onFermer }: { m: Mission; l: LivrableMission; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.examiner' })
  const { t: tc } = useTranslation()
  const f = useCollection('fichiers').find((x) => x.id === l.fichier.fichierId)
  const [decision, setDecision] = useState<'valider' | 'ajuster'>('valider')
  const [motif, setMotif] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreur = decision === 'ajuster' && motif.trim().length < 10 ? t('erreurMotif') : undefined
  const envoyer = async () => {
    setEssai(true)
    if (erreur) return
    setEnvoi(true)
    try {
      await deciderLivrable(m, l.id, decision === 'valider', motif)
      toast.success(decision === 'valider' ? t('valide') : t('ajustementEnvoye'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={l.titre}
      sousTitre={t('sousTitre')}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {decision === 'valider' ? t('boutonValider') : t('boutonAjuster')}
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2.5 text-sm">
        <b className="[overflow-wrap:anywhere]">{l.fichier.nom}</b>
        {f ? (
          <Button variant="outline" size="sm" onClick={() => telecharger(f.dataUrl, f.nom)}>
            {t('ouvrir')}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">{tc('piece.sansDocument')}</span>
        )}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-foreground">{t('decision')}</legend>
        <RadioGroup value={decision} onValueChange={(v) => setDecision(v as 'valider' | 'ajuster')} aria-label={t('decision')} className="flex flex-col gap-2">
          <RadioGroupOption value="valider">{t('valider')}</RadioGroupOption>
          <RadioGroupOption value="ajuster">{t('ajuster')}</RadioGroupOption>
        </RadioGroup>
      </fieldset>
      {decision === 'ajuster' && (
        <Champ id="aj-motif" label={t('motif')} requis erreur={essai ? erreur : undefined}>
          <Textarea id="aj-motif" rows={3} maxLength={600} value={motif} onChange={(e) => setMotif(e.target.value)} aria-invalid={(essai && !!erreur) || undefined} />
        </Champ>
      )}
    </Fenetre>
  )
}

/** Confirmer la fin de la mission (toutes les étapes payées, les livrables validés), puis évaluer. */
export function FenetreConfirmerFin({ m, onFermer, onConfirmee }: { m: Mission; onFermer: () => void; onConfirmee: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.confirmer' })
  const { t: tc } = useTranslation()
  const [coche, setCoche] = useState(false)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const payees = m.etapes.filter((e) => e.paiementId).length
  const valides = m.livres.filter((l) => l.statut === 'valide').length
  const envoyer = async () => {
    setEssai(true)
    if (!coche) return allerALErreur()
    setEnvoi(true)
    try {
      await confirmerFin(m)
      toast.success(t('fait'))
      onConfirmee()
    } catch (err) {
      console.error(err)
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
            {t('retour')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('bouton')}
          </Button>
        </>
      }
    >
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Fait libelle={t('etapes')} valeur={t('surTotal', { n: payees, total: m.etapes.length, montant: fcfa(totalMission(m)) })} />
        <Fait libelle={t('livrables')} valeur={t('sur', { n: valides, total: m.livres.length })} />
      </div>
      {m.messageFin && <Fait libelle={t('message')} valeur={<span className="font-normal">{m.messageFin}</span>} />}
      <CaseACocher label={t('accord')} checked={coche} onCheckedChange={(v) => setCoche(v === true)} erreur={essai && !coche ? t('erreur') : ''} />
      <Encadre ton="info">{t('probleme')}</Encadre>
    </Fenetre>
  )
}
