import { useTranslation } from 'react-i18next'
import { FileText, Star } from 'lucide-react'
import { useCollection } from '@/data'
import { useLectures, useOffresResumees } from '@/data/hooks'
import { cleCible, type Cible } from '@/modules/admin/moderation/moderationRegles'
import { CorpsOffre, EnTeteOffre } from '@/shared/blocs/Offre'
import { ApercuPublication } from '@/shared/blocs/Publication'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { demoDate, formaterDate } from '@/shared/utils/dates'
import { telecharger } from '@/shared/utils/fichiers'
import { cn } from '@/shared/utils/cn'
import { initials } from '@/shared/utils/format'
import { nombreDeVues, titreDe } from '@/shared/utils/publications'

/** Une note en étoiles pleines et vides (5). */
function Etoiles({ note }: { note: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn('size-4', i <= Math.round(note) ? 'fill-warning text-warning' : 'text-border')} />
      ))}
    </span>
  )
}

/** Un bloc de texte en entier (avis, commentaire, réponse), qui passe à la ligne. */
function Texte({ children, className }: { children: string; className?: string }) {
  return <p className={cn('text-sm leading-relaxed whitespace-pre-line text-foreground [overflow-wrap:anywhere]', className)}>{children}</p>
}

/**
 * Le contenu visé, tel que le site le montre (une seule base) : la
 * publication avec ses images, vidéos, document, domaines et sujets ;
 * l'actualité avec son image et son texte ; le document à ouvrir ; la photo
 * ou la vidéo ; l'avis avec sa note et la réponse de l'établissement ; le
 * commentaire et la publication qu'il commente. `texte` : ce qu'on montre
 * quand le contenu n'a pas d'aperçu propre (offre d'emploi).
 */
export function ApercuDuContenu({ cible, texte }: { cible: Cible; texte?: string }) {
  const { t } = useTranslation('admin-moderation', { keyPrefix: 'apercu' })
  const publications = useCollection('publications')
  const lectures = useLectures()
  const actualites = useCollection('actualites')
  const documents = useCollection('documents')
  const medias = useCollection('medias')
  const rubriques = useCollection('rubriquesGalerie')
  const fichiers = useCollection('fichiers')
  const avisEtab = useCollection('avisEtablissements')
  const avisAuto = useCollection('avisAutoEcoles')
  const etablissements = useCollection('etablissements')
  const commentaires = useCollection('commentaires')
  const experts = useCollection('experts')
  const offres = useOffresResumees({ fermees: true, toutes: true })
  const candidatures = useCollection('candidatures')
  const masque = useCollection('moderations').find((m) => m.id === cleCible(cible))
  const introuvable = <p className="text-sm text-muted-foreground">{t('introuvable')}</p>

  const corps = (() => {
    switch (cible.table) {
      case 'publications': {
        const p = publications.find((x) => x.id === cible.id)
        if (!p) return introuvable
        const auteur = experts.find((e) => e.id === p.auteurId)
        return (
          <article className="flex flex-col gap-3 border-y border-border bg-card p-4 sm:rounded-lg sm:border">
            <span className="flex items-center gap-2.5">
              {auteur?.photo ? <img src={auteur.photo} alt="" className="size-11 rounded-full object-cover" /> : <span aria-hidden className="grid size-11 place-items-center rounded-full bg-primary-tint text-sm font-extrabold text-primary-strong">{initials(auteur?.nom ?? '?')}</span>}
              <span className="flex min-w-0 flex-col">
                <b className="text-sm text-foreground">{auteur?.nom ?? '—'}</b>
                <span className="text-xs text-muted-foreground">{[auteur?.titre, formaterDate(p.publieeLe, 'moyenneHeure')].filter(Boolean).join(' · ')}</span>
              </span>
            </span>
            <ApercuPublication publication={p} />
            <p className="border-t border-border pt-3 text-xs text-muted-foreground">
              {[t('chiffres.vues', { count: nombreDeVues(p, lectures) }), t('chiffres.jaimes', { count: p.jaimes }), t('chiffres.commentaires', { count: p.commentaires + commentaires.filter((c) => c.publicationId === p.id && !c.supprime).length })].join(' · ')}
              {p.modifieeLe && ` · ${t('modifiee', { date: formaterDate(p.modifieeLe, 'moyenneHeure') })}`}
            </p>
          </article>
        )
      }
      case 'actualites': {
        const a = actualites.find((x) => x.id === cible.id)
        if (!a) return introuvable
        return (
          <>
            {a.image && <img src={a.image} alt="" className="h-56 w-full rounded-md object-cover" />}
            <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {a.categorie && <Badge variant="blue">{a.categorie}</Badge>}
              {demoDate(a.date)}
              {a.dateLimite && <span className="font-semibold text-foreground">{t('dateLimite', { date: formaterDate(a.dateLimite, 'longue') })}</span>}
            </span>
            <h3 className="text-titre-sm leading-tight font-extrabold [overflow-wrap:anywhere] text-foreground">{a.titre}</h3>
            {a.texte ? <Texte>{a.texte}</Texte> : <p className="text-sm text-muted-foreground">{t('sansTexte')}</p>}
          </>
        )
      }
      case 'documents': {
        const d = documents.find((x) => x.id === cible.id)
        if (!d) return introuvable
        const fichier = d.fichierId ? fichiers.find((f) => f.id === d.fichierId) : undefined
        return (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted px-3.5 py-3">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-destructive-soft text-destructive">
              <FileText className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <b className="text-sm [overflow-wrap:anywhere] text-foreground">{d.nom}</b>
              <span className="text-xs text-muted-foreground">{[d.categorie, d.type, d.taille, demoDate(d.date)].filter(Boolean).join(' · ')}</span>
            </span>
            {fichier ? (
              <Button variant="outline" size="sm" onClick={() => telecharger(fichier.dataUrl, fichier.nom)}>
                {t('ouvrirDocument')}
              </Button>
            ) : (
              <span className="text-xs font-semibold text-muted-foreground">{t('sansFichier')}</span>
            )}
          </div>
        )
      }
      case 'medias': {
        const m = medias.find((x) => x.id === cible.id)
        if (!m) return introuvable
        return (
          <>
            {m.video ? <video src={m.src} controls preload="metadata" className="max-h-[60vh] w-full rounded-md bg-foreground" /> : <img src={m.src} alt="" className="max-h-[60vh] w-full rounded-md bg-muted object-contain" />}
            <span className="text-sm text-muted-foreground">{t('album', { nom: rubriques.find((r) => r.id === m.rubrique)?.nom ?? '—' })}</span>
          </>
        )
      }
      case 'avisEtablissements':
      case 'avisAutoEcoles': {
        const a = (cible.table === 'avisEtablissements' ? avisEtab : avisAuto).find((x) => x.id === cible.id)
        if (!a) return introuvable
        const ecole = etablissements.find((e) => e.id === ('etablissementId' in a ? a.etablissementId : a.autoEcoleId))
        return (
          <>
            <p className="text-xs text-muted-foreground">{t('surEtablissement', { nom: ecole?.nom ?? '—' })}</p>
            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Etoiles note={a.note} />
              {t('note', { note: a.note })}
            </span>
            <Texte>{a.texte}</Texte>
            <div className="rounded-md border-l-4 border-primary-tint bg-background px-3.5 py-3">
              <p className="pb-1 text-xs font-bold text-foreground">{a.reponse ? t('reponse', { date: formaterDate(a.reponse.le, 'moyenne') }) : t('sansReponse')}</p>
              {a.reponse && <Texte>{a.reponse.texte}</Texte>}
            </div>
          </>
        )
      }
      case 'commentaires': {
        const c = commentaires.find((x) => x.id === cible.id)
        if (!c) return introuvable
        const p = publications.find((x) => x.id === c.publicationId)
        const parent = c.parentId ? commentaires.find((x) => x.id === c.parentId) : undefined
        return (
          <>
            <p className="text-xs text-muted-foreground">{t('surPublication', { titre: p ? titreDe(p) : '—' })}</p>
            {parent && (
              <div className="rounded-md border-l-4 border-border bg-background px-3.5 py-2.5">
                <p className="pb-0.5 text-xs font-bold text-foreground">{t('enReponseA', { auteur: parent.auteur })}</p>
                <Texte className="text-muted-foreground">{parent.texte}</Texte>
              </div>
            )}
            <Texte>{c.texte}</Texte>
          </>
        )
      }
      case 'offres': {
        const o = offres.find((x) => x.id === cible.id)
        if (!o) return introuvable
        return (
          <>
            <EnTeteOffre offre={o}>
              <p className="text-sm text-muted-foreground">{t('offre', { publiee: formaterDate(o.le, 'moyenne'), limite: formaterDate(o.dateLimite, 'moyenne'), count: candidatures.filter((c) => c.offreId === o.id).length })}</p>
            </EnTeteOffre>
            <CorpsOffre offre={o} />
          </>
        )
      }
      default:
        return texte ? <Texte className="rounded-md bg-background px-3.5 py-3">{texte}</Texte> : introuvable
    }
  })()

  return (
    <div className="flex flex-col gap-3">
      {masque && (
        <p className="rounded-md bg-secondary px-3.5 py-2.5 text-sm text-foreground-soft">
          {masque.motif ? t('masqueMotif', { motif: masque.motif }) : t('masque')}
        </p>
      )}
      {corps}
    </div>
  )
}
