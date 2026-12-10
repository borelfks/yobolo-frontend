import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck } from 'lucide-react'
import { useCollection } from '@/data'
import { ModesIntervention } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Fait } from '@/shared/blocs/Fiche'
import { CaseACocher, Champ, ChampTexte, Encadre, ListeEtiquettes } from '@/shared/blocs/Formulaire'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeDevis, DevisConsultant, Expert, ModeIntervention } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { MODES_INTERVENTION } from '@/shared/utils/consultation'
import { dateRelative } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { envoyerDevis, refuserDevis } from '@/shared/utils/missions'
import { commissionDe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const TON = { aEnvoyer: 'amber', envoye: 'blue', refuse: 'gray', retenu: 'green', nonRetenu: 'gray' } as const

/**
 * Une demande de devis comparatif reçue (canevas, page 6) : le besoin du
 * client, puis « Envoyer mon devis » (montant, délai, livrables, modes,
 * message) ou « Refuser » ; ensuite : devis envoyé, retenu (la mission) ou non retenu.
 */
export function DevisRecu() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const moi = useMoiConsultant()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const dd = useCollection('demandesDevis').find((x) => x.id === id)
  const d = useCollection('devisConsultant').find((x) => x.demandeDevisId === id && x.expertId === moi?.id)
  if (!moi || !dd || !d) return <MessagePage type="404" />
  return <Detail dd={dd} d={d} moi={moi} />
}

function Detail({ dd, d, moi }: { dd: DemandeDevis; d: DevisConsultant; moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'devis' })
  const { t: tc } = useTranslation()
  const [envoi, setEnvoi] = useState(false)
  const [refus, setRefus] = useState(false)
  const autres = dd.expertIds.length - 1
  const decision = d.statut === 'retenu' ? t('decision.retenu') : d.statut === 'nonRetenu' ? t('decision.nonRetenu') : d.statut === 'envoye' ? t('decision.attente') : undefined
  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace
        titre={dd.titre}
        sousTitre={t('sousTitre', { client: dd.clientNom, type: tc(`consultation.typesClient.${dd.clientType}`), quand: dateRelative(dd.le) })}
        miettes={[{ label: t('fil'), to: ROUTES.espaceConsultant.demandes }, { label: dd.reference }]}
        actions={
          d.statut === 'aEnvoyer' && (
            <span className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => setRefus(true)}>
                {t('refuser')}
              </Button>
              <Button onClick={() => setEnvoi(true)}>{t('envoyer')}</Button>
            </span>
          )
        }
      />
      <CartePro titre={t('besoin')} action={<Badge variant={TON[d.statut]}>{tc(`consultation.statutsDevis.${d.statut}`)}</Badge>}>
        <Encadre ton="info">{t('explication', { reference: dd.reference, client: dd.clientNom, count: dd.expertIds.length })}</Encadre>
        <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{dd.besoin}</p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Fait libelle={t('prestation')} valeur={tc(`consultation.prestationsService.${dd.prestation as 'audit'}`)} />
          <Fait libelle={t('mode')} valeur={tc(`consultation.modes.${dd.mode}`)} />
          <Fait libelle={t('delai')} valeur={tc(`consultation.delaisDevis.${dd.delai as 'semaines4'}`)} />
          {dd.budget && <Fait libelle={t('budget')} valeur={tc(`consultation.budgetsDevis.${dd.budget as 'moins200'}`)} />}
        </div>
        {dd.pieces.length > 0 && (
          <div>
            {dd.pieces.map((p) => (
              <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
            ))}
          </div>
        )}
        {d.statut === 'aEnvoyer' && <p className="text-xs text-muted-foreground">{t('compare', { count: autres })}</p>}
      </CartePro>
      {d.montant !== undefined && (
        <CartePro titre={t('votreDevis')} description={d.envoyeLe ? t('envoyeLe', { quand: dateRelative(d.envoyeLe) }) : undefined}>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Fait libelle={t('montant')} valeur={fcfa(d.montant)} />
            <Fait libelle={t('delai')} valeur={t('semaines', { count: d.semaines ?? 0 })} />
          </div>
          <ModesIntervention modes={d.modes} />
          <ul className="flex flex-col gap-1">
            {d.livrables.map((l) => (
              <li key={l} className="flex items-start gap-1.5 text-sm text-foreground-soft">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {l}
              </li>
            ))}
          </ul>
          {d.message && <p className="text-sm text-muted-foreground italic">« {d.message} »</p>}
        </CartePro>
      )}
      {decision && (
        <CartePro titre={t('decision.titre')}>
          <Encadre ton={d.statut === 'retenu' ? 'succes' : 'info'}>{decision}</Encadre>
          {d.statut === 'retenu' && dd.missionId && (
            <Button asChild className="self-start">
              <Lien to={ROUTES.espaceConsultant.mission(dd.missionId)}>{t('voirMission')}</Lien>
            </Button>
          )}
        </CartePro>
      )}
      {envoi && <FenetreDevis dd={dd} d={d} moi={moi} onFermer={() => setEnvoi(false)} />}
      {refus && (
        <Fenetre
          ouverte
          onFermer={() => setRefus(false)}
          titre={t('refus.titre')}
          sousTitre={t('refus.texte', { client: dd.clientNom })}
          pied={
            <>
              <Button variant="outline" onClick={() => setRefus(false)}>
                {t('annuler')}
              </Button>
              <Button
                variant="destructive-solid"
                onClick={() =>
                  void refuserDevis(dd, d, moi).then(() => {
                    toast(t('refus.fait'))
                    setRefus(false)
                  })
                }
              >
                {t('refuser')}
              </Button>
            </>
          }
        >
          <span className="sr-only">{t('refus.texte', { client: dd.clientNom })}</span>
        </Fenetre>
      )}
    </div>
  )
}

/** « Envoyer mon devis » : montant (sa part après 10 %), délai, livrables, modes d'intervention, message. */
function FenetreDevis({ dd, d, moi, onFermer }: { dd: DemandeDevis; d: DevisConsultant; moi: Expert; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'devis.form' })
  const { t: tc } = useTranslation()
  const [montant, setMontant] = useState('')
  const [semaines, setSemaines] = useState('')
  const [livrables, setLivrables] = useState<string[]>([])
  const [modes, setModes] = useState<ModeIntervention[]>([dd.mode])
  const [message, setMessage] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const prix = Number(montant.replace(/\s/g, ''))
  const duree = Number(semaines)
  const erreurs = {
    montant: !(prix >= 1000) ? t('erreurMontant') : undefined,
    semaines: !(duree >= 1 && duree <= 52) ? t('erreurDelai') : undefined,
    livrables: livrables.length === 0 ? t('erreurLivrables') : undefined,
    modes: modes.length === 0 ? t('erreurModes') : undefined,
  }
  const m: Partial<typeof erreurs> = essai ? erreurs : {}
  const envoyer = async () => {
    setEssai(true)
    if (Object.values(erreurs).some(Boolean)) return
    setEnvoi(true)
    try {
      await envoyerDevis(dd, d, moi, { montant: prix, semaines: duree, livrables, modes, message: message.trim() || undefined })
      toast.success(t('fait', { client: dd.clientNom }))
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
      sousTitre={t('sousTitre', { client: dd.clientNom, count: dd.expertIds.length - 1 })}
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ id="dv-montant" label={t('montant')} requis aide={prix >= 1000 ? t('net', { net: fcfa(prix - commissionDe(prix)) }) : undefined} erreur={m.montant}>
          <ChampTexte id="dv-montant" inputMode="numeric" value={montant} onChange={(e) => setMontant(e.target.value.replace(/[^\d\s]/g, ''))} aria-invalid={!!m.montant || undefined} />
        </Champ>
        <Champ id="dv-semaines" label={t('delai')} requis erreur={m.semaines}>
          <ChampTexte id="dv-semaines" inputMode="numeric" placeholder="3" value={semaines} onChange={(e) => setSemaines(e.target.value.replace(/\D/g, ''))} aria-invalid={!!m.semaines || undefined} />
        </Champ>
      </div>
      <Champ id="dv-livrables" label={t('livrables')} requis aide={t('entree')} erreur={m.livrables}>
        <ListeEtiquettes id="dv-livrables" valeurs={livrables} onChange={setLivrables} placeholder={t('livrableExemple')} invalide={!!m.livrables} maxLength={150} />
      </Champ>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-foreground">
          {t('modes')} <span className="text-destructive">*</span>
        </legend>
        {MODES_INTERVENTION.map((x) => (
          <CaseACocher key={x} label={tc(`consultation.modes.${x}`)} checked={modes.includes(x)} onCheckedChange={(v) => setModes(v === true ? [...modes, x] : modes.filter((y) => y !== x))} />
        ))}
        {m.modes && <p className="text-xs font-semibold text-destructive">{m.modes}</p>}
      </fieldset>
      <Champ id="dv-message" label={t('message')} facultatif>
        <Textarea id="dv-message" rows={3} maxLength={600} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Champ>
      <Encadre ton="info">{t('info')}</Encadre>
    </Fenetre>
  )
}
