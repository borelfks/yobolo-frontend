import { useState, type FormEvent } from 'react'
import { aChange } from '@/shared/utils/modifications'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Champ, ChampTelephone } from '@/shared/blocs/Formulaire'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Administrateur } from '@/shared/types'
import { ajouterAuJournal } from '@/modules/admin/journal'
import type { ParametresPlateforme } from '@/shared/types'
import { enregistrerReglagesPlateforme, MESSAGES, useReglagesPlateforme } from '@/modules/admin/parametres/plateforme'

type ReglagesPlateforme = Omit<ParametresPlateforme, 'id'>
import { GrilleChamps, PiedParametres } from './Formulaire'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'

/** Titre et aide d'une carte (« Messages automatiques », « Motifs de signalement »). */
function EnteteCarte({ id, titre, aide }: { id: string; titre: string; aide: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h2 id={id} className="text-lg font-extrabold">
        {titre}
      </h2>
      <p className="text-sm text-muted-foreground">{aide}</p>
    </div>
  )
}

/**
 * Paramètres › Plateforme : coordonnées de l'Assistance YIBOLO, messages
 * automatiques et motifs de signalement. L'enregistrement ajoute une ligne au
 * journal.
 */
export function OngletPlateforme({ moi }: { moi: Administrateur }) {
  const { t, i18n } = useTranslation('admin-parametres')
  const signalements = useContenusDuSite().signalements
  // Motifs de départ : ceux des signalements reçus.
  const motifsRecus = [...new Set(signalements.map((s) => s.motif))]
  const enregistres = useReglagesPlateforme()
  const depart = () => (enregistres ? { assistance: enregistres.assistance, messages: enregistres.messages, motifs: enregistres.motifs ?? motifsRecus } : { assistance: { nom: '', email: '', telephone: '', horaires: '' }, messages: { suspension: '', masque: '', reactivation: '' }, motifs: motifsRecus })
  const [r, setR] = useState<ReglagesPlateforme & { motifs: string[] }>(depart)
  const [nouveauMotif, setNouveauMotif] = useState('')
  const [enCours, setEnCours] = useState(false)
  const assistance = (p: Partial<ReglagesPlateforme['assistance']>) => setR((x) => ({ ...x, assistance: { ...x.assistance, ...p } }))

  const ajouterMotif = () => {
    const m = nouveauMotif.trim()
    if (!m) return
    if (r.motifs.some((x) => x.toLowerCase() === m.toLowerCase())) return void toast.error(t('plateforme.motifExiste'))
    setR((x) => ({ ...x, motifs: [...x.motifs, m] }))
    setNouveauMotif('')
  }

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault()
    setEnCours(true)
    try {
      await enregistrerReglagesPlateforme(r)
      const fr = i18n.getFixedT('fr', 'admin-parametres')
      await ajouterAuJournal({ qui: moi.nom, action: fr('plateforme.journal.action'), objet: fr('plateforme.journal.objet'), ton: 'blue' })
      toast.success(t('pied.succes'))
    } catch (err) {
      console.error(err)
      toast.error(t('pied.erreur'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={(e) => void enregistrer(e)} className="flex flex-col gap-2 md:gap-4">
      <CarteSection label={t('plateforme.assistance.titre')}>
        <EnteteCarte id="pl-assistance" titre={t('plateforme.assistance.titre')} aide={t('plateforme.assistance.aide')} />
        <GrilleChamps>
          <Champ id="pl-nom" label={t('plateforme.assistance.nom')}>
            <Input id="pl-nom" value={r.assistance.nom} onChange={(e) => assistance({ nom: e.target.value })} />
          </Champ>
          <Champ id="pl-email" label={t('plateforme.assistance.email')}>
            <Input id="pl-email" type="email" value={r.assistance.email} onChange={(e) => assistance({ email: e.target.value })} />
          </Champ>
          <Champ id="pl-tel" label={t('plateforme.assistance.telephone')}>
            <ChampTelephone taille="md" autoComplete="tel-national" id="pl-tel" value={r.assistance.telephone} onChange={(e) => assistance({ telephone: e.target.value })} />
          </Champ>
          <Champ id="pl-horaires" label={t('plateforme.assistance.horaires')}>
            <Input id="pl-horaires" value={r.assistance.horaires} onChange={(e) => assistance({ horaires: e.target.value })} />
          </Champ>
        </GrilleChamps>
      </CarteSection>

      <CarteSection label={t('plateforme.messages.titre')}>
        <EnteteCarte id="pl-messages" titre={t('plateforme.messages.titre')} aide={t('plateforme.messages.aide')} />
        {MESSAGES.map((m) => (
          <div key={m} className="border-t border-border pt-3">
            <Champ id={`pl-message-${m}`} label={t(`plateforme.messages.${m}`)}>
              <Textarea id={`pl-message-${m}`} rows={3} value={r.messages[m]} onChange={(e) => setR((x) => ({ ...x, messages: { ...x.messages, [m]: e.target.value } }))} />
            </Champ>
          </div>
        ))}
      </CarteSection>

      <CarteSection label={t('plateforme.motifs.titre')}>
        <EnteteCarte id="pl-motifs" titre={t('plateforme.motifs.titre')} aide={t('plateforme.motifs.aide')} />
        <ul className="flex flex-wrap gap-2" aria-labelledby="pl-motifs">
          {r.motifs.map((m) => (
            <li key={m} className="inline-flex h-[34px] items-center gap-1.5 rounded-full bg-secondary pr-1.5 pl-3 text-sm font-semibold">
              {m}
              <button
                type="button"
                onClick={() => setR((x) => ({ ...x, motifs: x.motifs.filter((y) => y !== m) }))}
                aria-label={t('plateforme.motifs.retirer', { motif: m })}
                className="grid size-[26px] cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Input
            value={nouveauMotif}
            onChange={(e) => setNouveauMotif(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                ajouterMotif()
              }
            }}
            aria-label={t('plateforme.motifs.nouveau')}
            placeholder={t('plateforme.motifs.exemple')}
            className="w-auto flex-[1_1_220px]"
          />
          <Button type="button" variant="secondary" onClick={ajouterMotif}>
            {t('plateforme.motifs.ajouter')}
          </Button>
        </div>
      </CarteSection>
      <PiedParametres
        onAnnuler={() => {
          setR(depart())
          setNouveauMotif('')
        }}
        enCours={enCours}
        modifie={aChange(r, depart())}
      />
    </form>
  )
}
