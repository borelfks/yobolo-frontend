import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Bell, CircleCheck, Check, Info, LayoutList, ListChecks, Mail, MessageSquare, Search, TriangleAlert, X } from 'lucide-react'
import { useCollection } from '@/data'
import type { OffreResumee } from '@/data/hooks'
import { retirerCandidature } from '@/modules/emploi/candidat/candidatCandidature'
import { CarteCandidature, CarteTitre, EtapesCandidature } from '@/modules/emploi/candidat/components/candidature/BlocsCandidature'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { Carte } from '@/shared/blocs/Fiche'
import { Champ, Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupItem } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Candidature, MotifRetrait } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/** Les motifs proposés, dans l'ordre du document du client (page 8). */
const MOTIFS: MotifRetrait[] = ['autreOpportunite', 'projet', 'indisponible', 'autre', 'nePasPreciser']
const MAX_COMMENTAIRE = 500

/** L'en-tête d'un écran du retrait : une pastille, le titre, une phrase. */
function EnTeteRetrait({ icone, ton, titre, texte, centre = false }: { icone: typeof Info; ton: 'attention' | 'succes'; titre: string; texte: React.ReactNode; centre?: boolean }) {
  const Icone = icone
  return (
    <div className={centre ? 'flex flex-col items-center gap-2 px-4 pt-2 text-center lg:px-0' : 'flex items-center gap-3 px-4 pt-2 lg:px-0'}>
      <span className={ton === 'attention' ? 'grid size-12 shrink-0 place-items-center rounded-lg bg-warning-soft text-warning-strong' : 'grid size-12 shrink-0 place-items-center rounded-full bg-success-soft text-success'}>
        <Icone className="size-6" aria-hidden />
      </span>
      <div className="flex flex-col">
        <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] lg:text-2xl">{titre}</h1>
        <p className="text-sm text-muted-foreground">{texte}</p>
      </div>
    </div>
  )
}

/**
 * « Retirer ma candidature ? » (document du client, page 8 ; 2026-12-29) : l'offre,
 * un motif facultatif (et un commentaire si « Autre »), ce qui sera enregistré ;
 * « Garder ma candidature » ou « Confirmer le retrait ». Rien n'est retiré avant.
 */
export function RetirerCandidature({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature.retrait' })
  const { t: tc } = useTranslation('candidat', { keyPrefix: 'candidature' })
  const navigate = useNavigate()
  const entretiens = useCollection('entretiens')
  const [motif, setMotif] = useState<MotifRetrait | ''>('')
  const [commentaire, setCommentaire] = useState('')
  const [enCours, setEnCours] = useState(false)
  const confirmer = async () => {
    setEnCours(true)
    try {
      await retirerCandidature(c, entretiens, {
        motif: motif || undefined,
        commentaire: motif === 'autre' ? commentaire : undefined,
        notification: { titre: t('notifTitre'), texte: t('notifTexte', { nom: c.nom, offre: o.titre }) },
      })
      void navigate({ href: ROUTES.candidature(c.id, 'retiree'), replace: true, ignoreBlocker: true })
    } catch (e) {
      console.error(e)
      toast.error(tc('echec'))
      setEnCours(false)
    }
  }
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <Ariane className="px-4 pt-3 lg:px-0 lg:pt-0" items={[{ label: t('fil'), to: ROUTES.candidatures }, { label: t('titreCourt') }]} />
      <EnTeteRetrait icone={TriangleAlert} ton="attention" titre={t('titre')} texte={t('texte')} />
      <CarteCandidature c={c} offre={o} />
      <Carte className="gap-4">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-base font-bold text-foreground">
            {t('pourquoi')} <span className="text-sm font-normal text-muted-foreground">{t('facultatif')}</span>
          </legend>
          <RadioGroup value={motif} onValueChange={(v) => setMotif(MOTIFS.find((m) => m === v) ?? '')} className="flex flex-col gap-3">
            {MOTIFS.map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                <RadioGroupItem value={m} />
                {t(`motifs.${m}`)}
              </label>
            ))}
          </RadioGroup>
        </fieldset>
        <Champ id="retrait-commentaire" label={t('commentaire')} aide={t('commentaireAide', { n: commentaire.length, max: MAX_COMMENTAIRE })}>
          <Textarea id="retrait-commentaire" rows={3} maxLength={MAX_COMMENTAIRE} disabled={motif !== 'autre'} placeholder={t('commentaireExemple')} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
        </Champ>
      </Carte>
      <Encadre ton="info" icone={Info} className="max-lg:mx-4">
        {t('information')}
      </Encadre>
      {/* Sur téléphone, « Garder ma candidature » en haut ; sur ordinateur, les boutons au bout, à droite (ordre inversé : « justify-start »). */}
      <PiedFormulaire className="lg:flex-row-reverse lg:justify-start">
        <Button variant="outline" className="border-destructive bg-card text-destructive hover:bg-destructive-soft hover:text-destructive" loading={enCours} onClick={() => void confirmer()}>
          {t('confirmer')}
        </Button>
        <Button onClick={() => void navigate({ href: ROUTES.candidature(c.id, 'conservee'), replace: true })}>{t('garder')}</Button>
      </PiedFormulaire>
    </div>
  )
}

/**
 * « Votre candidature est conservée » (document du client, page 9) : rien n'a
 * changé ; son état, sa progression, les notifications et les messages ; revenir au suivi.
 */
export function CandidatureConservee({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature.retrait' })
  const entretiens = useCollection('entretiens')
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <EnTeteRetrait icone={Check} ton="succes" titre={t('conservee.titre')} texte={t('conservee.texte')} centre />
      <CarteCandidature c={c} offre={o} />
      <CarteTitre icone={LayoutList} titre={t('conservee.progression')}>
        <EtapesCandidature c={c} entretiens={entretiens} compacte />
      </CarteTitre>
      <div className="grid gap-2 sm:grid-cols-2 lg:gap-4">
        <Encadre ton="info" icone={Bell} className="max-lg:mx-4">
          <b>{c.notifications === false ? t('conservee.notificationsCoupees') : t('conservee.notifications')}</b> {t('conservee.notificationsTexte')}
        </Encadre>
        <Encadre ton="info" icone={MessageSquare} className="max-lg:mx-4">
          <b>{t('conservee.messages')}</b> {t('conservee.messagesTexte')}
        </Encadre>
      </div>
      <PiedFormulaire className="lg:flex-row-reverse lg:justify-start">
        <Button asChild variant="outline" className="bg-card">
          <Lien to={ROUTES.candidatures}>
            <ListChecks aria-hidden />
            {t('voirCandidatures')}
          </Lien>
        </Button>
        <Button asChild>
          <Lien to={ROUTES.candidature(c.id)}>
            <LayoutList aria-hidden />
            {t('conservee.revenir')}
          </Lien>
        </Button>
      </PiedFormulaire>
    </div>
  )
}

/**
 * « Candidature retirée » (document du client, page 9) : la confirmation, l'offre
 * « Retirée », le motif, et ce qui se passe maintenant (l'entreprise est prévenue,
 * l'action est dans l'historique, les messages restent lisibles).
 */
export function CandidatureRetiree({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'candidature.retrait' })
  const [bandeau, setBandeau] = useState(true)
  const suites = [
    { cle: 'entreprise', icone: Mail },
    { cle: 'historique', icone: ListChecks },
    { cle: 'messages', icone: MessageSquare },
    { cle: 'offre', icone: CircleCheck },
  ] as const
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      {bandeau && (
        <div role="status" className="mx-4 flex items-start gap-2.5 rounded-sm border border-success-line bg-success-wash px-3.5 py-3 text-sm text-success lg:mx-0">
          <CircleCheck className="mt-px size-[18px] shrink-0" aria-hidden />
          <span className="flex-1">
            <b>{t('retiree.confirmationTitre')}</b> {t('retiree.confirmationTexte')}
          </span>
          <Button variant="ghost" size="icon-sm" className="-my-1 shrink-0 rounded-full text-success" aria-label={t('retiree.fermer')} onClick={() => setBandeau(false)}>
            <X aria-hidden />
          </Button>
        </div>
      )}
      <EnTeteRetrait icone={Check} ton="succes" titre={t('retiree.titre')} texte={t('retiree.texte', { offre: o.titre })} />
      <CarteCandidature c={c} offre={o} />
      {c.motifRetrait && c.motifRetrait !== 'nePasPreciser' && (
        <Encadre ton="info" icone={Info} className="max-lg:mx-4">
          <b>{t('retiree.motif')}</b> {c.motifRetrait === 'autre' && c.commentaireRetrait ? c.commentaireRetrait : t(`motifs.${c.motifRetrait}`)}
        </Encadre>
      )}
      <CarteTitre icone={ListChecks} titre={t('retiree.suite')}>
        <ul className="flex flex-col">
          {suites.map(({ cle, icone: Icone }) => (
            <li key={cle} className="flex items-start gap-3 border-b border-border py-2.5 text-sm text-foreground last:border-b-0">
              <Icone className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              {t(`retiree.suites.${cle}`)}
            </li>
          ))}
        </ul>
      </CarteTitre>
      <PiedFormulaire className="lg:flex-row-reverse lg:justify-start">
        <Button asChild variant="outline" className="bg-card">
          <Lien to={ROUTES.emploi}>
            <Search aria-hidden />
            {t('retiree.autresOffres')}
          </Lien>
        </Button>
        <Button asChild>
          <Lien to={ROUTES.candidatures}>
            <ListChecks aria-hidden />
            {t('voirCandidatures')}
          </Lien>
        </Button>
      </PiedFormulaire>
    </div>
  )
}
