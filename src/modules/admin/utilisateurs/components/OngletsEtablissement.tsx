import { useState } from 'react'
import { BarChart3, Flag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { deciderSignalement, ecrireStatut } from '@/modules/admin/moderation/moderationEcritures'
import { cibleDeCle, type SignalementTraite } from '@/modules/admin/moderation/moderationRegles'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { CarteSection, Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { EmptyState } from '@/shared/blocs/Etats'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { ContenuEcole } from '@/shared/types'
import { useTypeContenu } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import { VoirContenu } from '@/modules/admin/moderation/components/VoirContenu'
import { RangeeContenu } from './RangeeContenu'

export type Tuile = { cle: string; nom: string; valeur: string; detail?: string }

/** Une rangée de tuiles de chiffres (2 par ligne sur téléphone ; `colonnes` sur ordinateur). */
export function TuilesChiffres({ label, tuiles }: { label: string; tuiles: Tuile[] }) {
  const colonnes = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' }[Math.min(4, Math.max(1, tuiles.length)) as 1 | 2 | 3 | 4]
  return (
    <CarteSection label={label}>
      <Grille colonnes="quatre" className={colonnes}>
        {tuiles.map((k) => (
          <TuileChiffre key={k.cle} nom={k.nom} valeur={k.valeur} detail={k.detail} />
        ))}
      </Grille>
    </CarteSection>
  )
}

/** La carte « Visuels » : logo, bannière de couverture et galerie (photos et affiches des vidéos). */
export function CarteVisuels({ nom, logo, couverture, galerie, detail }: { nom: string; logo?: string; couverture?: string; galerie: string[]; detail: string }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <CarteSection>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-extrabold">{t('visuels.titre')}</h2>
        <span className="text-meta font-medium text-muted-foreground">{detail}</span>
      </div>
      <div className="grid grid-cols-[96px_minmax(0,1fr)] items-end gap-3.5">
        <figure className="m-0 flex flex-col gap-1.5">
          {logo ? <img src={logo} alt={t('fiche.logo', { nom })} className="size-24 rounded-xl border border-border object-cover" /> : <span className="size-24 rounded-xl bg-muted" />}
          <figcaption className="text-xs font-medium text-muted-foreground">{t('visuels.logo')}</figcaption>
        </figure>
        <figure className="m-0 flex min-w-0 flex-col gap-1.5">
          {couverture ? <img src={couverture} alt={t('visuels.banniere')} className="h-24 w-full rounded-lg object-cover" /> : <span className="h-24 w-full rounded-lg bg-muted" />}
          <figcaption className="text-xs font-medium text-muted-foreground">{t('visuels.couverture')}</figcaption>
        </figure>
      </div>
      {galerie.length > 0 && (
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {galerie.slice(0, 12).map((src, i) => (
            <img key={`${src}-${i}`} src={src} alt="" className="h-16 w-full rounded-md object-cover" />
          ))}
        </div>
      )}
    </CarteSection>
  )
}

/** Établissement › Statistiques : la note (calculée des avis) ; les vues ne sont pas encore mesurées par établissement. */
export function StatistiquesEtablissement({ tuiles }: { tuiles: Tuile[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <>
      <TuilesChiffres label={t('statistiques.aria')} tuiles={tuiles} />
      <CarteSection id="vues" titre={t('statistiques.vues')}>
        <EmptyState icone={BarChart3} titre={t('statistiques.videTitre')} texte={t('statistiques.videTexte')} className="border-0 py-6" />
      </CarteSection>
    </>
  )
}

/** Établissement › Contenus : chiffres, puis les contenus publiés, qu'on peut masquer ou rétablir. */
export function ContenusEtablissement({ tuiles, contenus }: { tuiles: Tuile[]; contenus: ContenuEcole[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  const type = useTypeContenu()
  const moi = useAdministrateur()
  const basculer = async (c: ContenuEcole) => {
    try {
      await ecrireStatut(cibleDeCle(c.id), c.statut === 'Visible', '', moi?.nom)
      toast.success(c.statut === 'Visible' ? t('moderation.masque') : t('moderation.retabli'))
    } catch (e) {
      console.error(e)
      toast.error(t('erreurAction'))
    }
  }
  return (
    <>
      <TuilesChiffres label={t('contenus.aria')} tuiles={tuiles} />
      <CarteSection id="contenus" titre={t('contenus.titre')}>
        {contenus.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('contenus.vide')}</p>
        ) : (
          <div>
            {contenus.map((c) => (
              <RangeeContenu key={c.id} type={type(c.type)} titre={c.titre} detail={c.quand} statut={c.statut} surBascule={() => basculer(c)} voir={<VoirContenu cible={cibleDeCle(c.id)} qui={[c.etablissement, c.quand].filter((x) => x && x !== '—').join(' · ')} />} />
            ))}
          </div>
        )}
      </CarteSection>
    </>
  )
}

/** Établissement › Signalements : ceux qui le visent ; ceux à traiter se masquent ou s'ignorent. */
export function SignalementsEtablissement({ signalements }: { signalements: SignalementTraite[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <CarteSection id="signalements" titre={t('signalements.titre')}>
      {signalements.length === 0 ? <p className="text-sm text-muted-foreground">{t('signalements.vide')}</p> : <div>{signalements.map((s) => <LigneSignalement key={s.id} s={s} />)}</div>}
    </CarteSection>
  )
}

function LigneSignalement({ s }: { s: SignalementTraite }) {
  const { t } = useTranslation('admin-utilisateurs')
  const moi = useAdministrateur()
  const type = useTypeContenu()
  const [envoi, setEnvoi] = useState<'Masqué' | 'Ignoré' | null>(null)
  const aTraiter = s.statut === 'a-traiter'
  const traiter = async (statut: 'Masqué' | 'Ignoré') => {
    setEnvoi(statut)
    try {
      if (statut === 'Masqué' && s.cible) await ecrireStatut(s.cible, true, s.motif, moi?.nom)
      await deciderSignalement(s, statut, moi?.nom ?? '')
      toast.success(statut === 'Masqué' ? t('signalements.masque') : t('signalements.ignore'))
    } catch (e) {
      console.error(e)
      toast.error(t('erreurAction'))
    }
    setEnvoi(null)
  }
  const suite = s.statut === 'Masqué' ? t('signalements.masquePar', { qui: s.traitePar ?? '' }) : s.statut === 'Ignoré' ? t('signalements.ignorePar', { qui: s.traitePar ?? '' }) : ''
  return (
    <Rangee
      className="items-start"
      debut={<Pastille icone={Flag} ton="rouge" />}
      titre={
        <span className="flex flex-col gap-1">
          <span className="flex flex-wrap gap-1.5 font-normal">
            <Badge variant="blue">{type(s.type)}</Badge>
            <Badge variant={aTraiter ? 'amber' : 'gray'}>{aTraiter ? t('signalements.aTraiter') : t('signalements.traite')}</Badge>
          </span>
          {s.contenu}
        </span>
      }
      detail={[t('signalements.nombre', { count: s.nombre }), t('signalements.motif', { motif: s.motif.toLowerCase() }), s.quand.toLowerCase(), suite].filter(Boolean).join(' · ')}
      fin={
        aTraiter ? (
          <span className="flex flex-wrap gap-2">
            <Button variant="destructive" size="sm" className="text-meta" loading={envoi === 'Masqué'} disabled={envoi !== null} onClick={() => void traiter('Masqué')}>
              {t('signalements.masquer')}
            </Button>
            <Button variant="outline" size="sm" className="text-meta" loading={envoi === 'Ignoré'} disabled={envoi !== null} onClick={() => void traiter('Ignoré')}>
              {t('signalements.ignorer')}
            </Button>
          </span>
        ) : undefined
      }
    />
  )
}
