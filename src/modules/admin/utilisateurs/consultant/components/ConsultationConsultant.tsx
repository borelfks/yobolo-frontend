import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { BoutonsDecision } from '@/modules/admin/utilisateurs/components/BoutonsDecision'
import { RangeePiece } from '@/modules/admin/utilisateurs/components/Pieces'
import { useVerificationConsultant } from '@/modules/admin/utilisateurs/consultant/hooks/useVerificationConsultant'
import { CarteSection } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Expert, ServiceConsultant, StatutVerification } from '@/shared/types'
import { CLE_VERIFICATION, MODES_INTERVENTION, TON_VERIFICATION } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'

const etat = (s: StatutVerification): 'valide' | 'refuse' | 'attente' => (s === 'Validée' ? 'valide' : s === 'Refusée' ? 'refuse' : 'attente')

/** La vérification d'une expertise ou d'un document, en badge. */
function Statut({ statut }: { statut: StatutVerification }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'consultant.verification' })
  return <Badge variant={TON_VERIFICATION[statut]}>{t(`statuts.${CLE_VERIFICATION[statut]}`)}</Badge>
}

/**
 * Fiche du consultant › Expertises : chacune avec son domaine, son niveau, ses
 * compétences et ses justificatifs à ouvrir ; Valider, ou Refuser avec un motif.
 * Validée, elle paraît sur sa page publique.
 */
export function ExpertisesConsultant({ x }: { x: Expert }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'consultant.verification' })
  const { t: tc } = useTranslation()
  const expertises = useCollection('expertisesConsultant')
    .filter((e) => e.expertId === x.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const domaines = useCollection('domainesExpertise')
  const { valider, refuser } = useVerificationConsultant(x)
  return (
    <CarteSection titre={t('expertise.titre')}>
      <p className="text-sm text-muted-foreground">{t('expertise.aide')}</p>
      {expertises.length === 0 && <p className="text-sm text-muted-foreground">{t('expertise.vide')}</p>}
      {expertises.map((e) => (
        <article key={e.id} className="flex flex-col gap-2 border-t border-border pt-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <b className="text-base break-words">{e.titre}</b>
                <Statut statut={e.statut} />
              </span>
              <span className="text-meta text-muted-foreground">{[domaines.find((d) => d.id === e.domaine)?.nom, tc(`consultation.niveaux.${e.niveau}`), t('expertise.annees', { count: e.annees }), t('expertise.envoyee', { date: formaterDate(e.le, 'moyenne') })].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <BoutonsDecision
                etat={etat(e.statut)}
                textes={{ valider: t('expertise.valider'), refuser: t('expertise.refuser'), refusTitre: t('expertise.refusTitre', { titre: e.titre }), refusTexte: t('expertise.refusTexte') }}
                onValider={() => valider({ table: 'expertisesConsultant', id: e.id, titre: e.titre })}
                onRefuser={(motif) => refuser({ table: 'expertisesConsultant', id: e.id, titre: e.titre }, motif)}
              />
            </div>
          </div>
          <p className="text-sm break-words text-foreground-soft">{e.description}</p>
          <ul className="flex flex-wrap gap-1.5">
            {e.competences.map((k) => (
              <li key={k}>
                <Badge variant="gray">{k}</Badge>
              </li>
            ))}
          </ul>
          {e.statut === 'Refusée' && e.motif && <p className="text-sm font-semibold text-destructive">{t('motif', { motif: e.motif })}</p>}
          <div>
            {e.justificatifs.map((j) => (
              <RangeePiece key={j.nom} titre={j.nom} fichierId={j.fichierId} />
            ))}
          </div>
        </article>
      ))}
    </CarteSection>
  )
}

/** Fiche du consultant › Documents : ceux qu'il a ajoutés depuis son inscription (diplôme, attestation…), à ouvrir puis Valider ou Refuser. */
export function DocumentsAjoutes({ x }: { x: Expert }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'consultant.verification' })
  const { t: tc } = useTranslation()
  const documents = useCollection('documentsConsultant')
    .filter((d) => d.expertId === x.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const { valider, refuser } = useVerificationConsultant(x)
  if (documents.length === 0) return null
  return (
    <CarteSection titre={t('document.titre')}>
      {documents.map((d) => (
        <article key={d.id} className="flex flex-col gap-1 border-t border-border pt-3 first-of-type:border-t-0 first-of-type:pt-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <RangeePiece titre={d.intitule} detail={[tc(`consultation.typesDocument.${d.type}`), d.organisme, d.annee].join(' · ')} fichierId={d.fichier.fichierId} />
            </div>
            <span className="flex flex-wrap items-center gap-2">
              <Statut statut={d.statut} />
              <BoutonsDecision
                etat={etat(d.statut)}
                textes={{ valider: t('document.valider'), refuser: t('document.refuser'), refusTitre: t('document.refusTitre', { titre: d.intitule }), refusTexte: t('document.refusTexte') }}
                onValider={() => valider({ table: 'documentsConsultant', id: d.id, titre: d.intitule })}
                onRefuser={(motif) => refuser({ table: 'documentsConsultant', id: d.id, titre: d.intitule }, motif)}
              />
            </span>
          </div>
          {d.statut === 'Refusée' && d.motif && <p className="text-sm font-semibold text-destructive">{t('motif', { motif: d.motif })}</p>}
        </article>
      ))}
    </CarteSection>
  )
}

/** Fiche du consultant › Services : ses consultations, formations et packs ; l'équipe peut en masquer un (il n'est plus montré sur le site). */
export function ServicesDuConsultant({ x }: { x: Expert }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'consultant.verification' })
  const { t: tc } = useTranslation()
  const services = useCollection('servicesConsultant').filter((s) => s.expertId === x.id)
  const masques = new Set(useCollection('moderations').map((m) => m.id))
  const { masquerService } = useVerificationConsultant(x)
  const masque = (s: ServiceConsultant) => masques.has(`servicesConsultant:${s.id}`)
  // Une formation : le prix d'une place de ses sessions (le plus bas), ou gratuite.
  const prix = (s: ServiceConsultant) => (s.tarif === undefined ? tc('consultation.tarifications.devis') : s.type === 'formation' ? (s.tarif === 0 ? t('service.gratuite') : t('service.prixPlace', { prix: fcfa(s.tarif) })) : fcfa(s.tarif))
  return (
    <CarteSection titre={t('service.titre', { n: services.length })}>
      <p className="text-sm text-muted-foreground">{t('service.aide')}</p>
      <TableauDonnees<ServiceConsultant>
        label={t('service.titre', { n: services.length })}
        donnees={services}
        getId={(s) => s.id}
        unite={t('service.unite')}
        colonnes={[
          { id: 'titre', entete: t('service.colonnes.service'), largeur: 'minmax(0, 2fr)', cellule: (s) => <span className="flex flex-col"><b className="text-ui break-words">{s.titre}</b><span className="text-xs text-muted-foreground">{tc(`consultation.typesService.${s.type}`)}</span></span> },
          { id: 'modes', entete: t('service.colonnes.modes'), largeur: 'minmax(0, 1fr)', cellule: (s) => MODES_INTERVENTION.filter((m) => s.modes.includes(m)).map((m) => tc(`consultation.modesCourts.${m}`)).join(', ') },
          { id: 'prix', entete: t('service.colonnes.prix'), largeur: '140px', cellule: prix },
          { id: 'etat', entete: t('service.colonnes.etat'), largeur: '170px', cellule: (s) => (masque(s) ? <Badge variant="red">{t('service.etats.masque')}</Badge> : s.actif ? <Badge variant="green">{t('service.etats.enLigne')}</Badge> : <Badge variant="gray">{t('service.etats.desactive')}</Badge>) },
        ]}
        actions={(s) => (
          <Button size="sm" variant={masque(s) ? 'secondary' : 'outline'} onClick={() => void masquerService(s.id, s.titre, !masque(s))}>
            {masque(s) ? t('service.retablir') : t('service.masquer')}
          </Button>
        )}
        largeurActions="110px"
        vide={{ titre: t('service.vide') }}
      />
    </CarteSection>
  )
}
