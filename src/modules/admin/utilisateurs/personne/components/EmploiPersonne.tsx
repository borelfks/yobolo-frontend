import { useTranslation } from 'react-i18next'
import { Award, BadgeCheck, BriefcaseBusiness, FileText, GraduationCap, IdCard } from 'lucide-react'
import { useCollection } from '@/data'
import { useCandidaturesCompte, useCandidatureVerifiee, useNomenclature, useNomsDomaines, useProfilPro } from '@/data/hooks'
import { BoutonsDecision } from '@/modules/admin/utilisateurs/components/BoutonsDecision'
import { useValidationProfilPro } from '@/modules/admin/utilisateurs/hooks/useValidationProfilPro'
import { BadgeCandidature, BadgeVerifie } from '@/shared/blocs/BadgesEmploi'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { CLE_STATUT_PROFIL_PRO, postesRecherches, TON_PROFIL_PRO, projetsDe } from '@/shared/utils/emploi'
import { tailleFichier } from '@/shared/utils/fichiers'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { BoutonVoirFichier } from '@/shared/blocs/ApercuFichier'

/** Une ligne « intitulé : valeur ». */
function Ligne({ cle, valeur }: { cle: string; valeur?: string }) {
  if (!valeur) return null
  return (
    <div className="grid gap-1 border-t border-border py-2.5 first:border-t-0 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-meta font-semibold text-muted-foreground">{cle}</dt>
      <dd className="min-w-0 text-sm text-foreground">{valeur}</dd>
    </div>
  )
}

/**
 * Personne › Profil professionnel (canevas « AdminPersonneProfilPro ») : son
 * état, la référence de son dossier, ce qu'elle cherche et son parcours, puis le CV, le document de
 * chaque diplôme / certification et les pièces de son dossier à ouvrir avant de décider (les entreprises
 * n'en voient que les noms) ; Valider ou Refuser avec un motif.
 */
export function ProfilProPersonne({ compteId, nom }: { compteId: string; nom: string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'profilPro' })
  const { t: tc } = useTranslation()
  const profil = useProfilPro(compteId)
  const fichiers = useCollection('fichiers')
  const domaines = useNomsDomaines()(profil?.domaines).join(', ')
  const nomenclature = useNomenclature()
  const { valider, refuser } = useValidationProfilPro()
  if (!profil?.metiers.length) return <p className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">{t('aucun')}</p>
  const doc = (id: string | undefined, titre: string, detail: string, icone = FileText) => {
    const f = fichiers.find((x) => x.id === id)
    return (
      <Rangee
        key={titre}
        debut={<Pastille icone={icone} ton="bleu" carree />}
        titre={titre}
        detail={[detail, f && `${f.nom} · ${tailleFichier(f.taille)}`].filter(Boolean).join(' · ')}
        fin={
          f ? (
            <BoutonVoirFichier fichier={f}>{t('voir')}</BoutonVoirFichier>
          ) : (
            <span className="text-xs text-muted-foreground">{t('sansDocument')}</span>
          )
        }
      />
    )
  }
  return (
    <>
      <CarteSection
        titre={t('titre')}
        aside={
          profil.statut && (
            <span className="flex flex-wrap gap-2">
              <BoutonsDecision
                etat={profil.statut === 'Validé' ? 'valide' : profil.statut === 'Refusé' ? 'refuse' : 'attente'}
                textes={{ valider: t('valider'), refuser: t('refuser'), refusTitre: t('refusTitre', { nom }), refusTexte: t('refusTexte') }}
                onValider={() => valider(profil, nom)}
                onRefuser={(motif) => refuser(profil, nom, motif)}
              />
            </span>
          )
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* La photo du profil professionnel (à lui : elle ne change pas celle du compte). */}
          {profil.photo && <img src={profil.photo} alt={t('photo', { nom })} className="size-12 rounded-lg object-cover" />}
          {profil.statut ? <Badge variant={TON_PROFIL_PRO[profil.statut]}>{tc(`emploi.profilPro.${CLE_STATUT_PROFIL_PRO[profil.statut]}`)}</Badge> : <Badge variant="gray">{tc('emploi.profilPro.brouillon')}</Badge>}
          {profil.statut === 'Validé' && <BadgeVerifie long />}
          {profil.le && <span className="text-meta text-muted-foreground">{t('envoye', { quand: dateRelative(profil.le) })}</span>}
        </div>
        {profil.statut === 'Refusé' && profil.motifRefus && <Encadre ton="erreur">{t('motifActuel', { motif: profil.motifRefus })}</Encadre>}
        <dl>
          <Ligne cle={t('reference')} valeur={profil.reference} />
          <Ligne cle={t('metier')} valeur={postesRecherches(profil)} />
          <Ligne cle={t('filieres')} valeur={(profil.filieres ?? []).map((id) => nomenclature.find((e) => e.id === id)?.nom ?? id).join(', ')} />
          <Ligne cle={t('domaines')} valeur={domaines} />
          <Ligne cle={t('localisation')} valeur={[profil.ville, profil.pays].filter(Boolean).join(', ')} />
          <Ligne cle={t('disponibilite')} valeur={tc(`emploi.disponibilites.${profil.disponibilite}`)} />
          <Ligne cle={t('specialites')} valeur={profil.specialites.join(', ')} />
          <Ligne cle={t('niveau')} valeur={profil.niveau && tc(`emploi.niveaux.${profil.niveau}`)} />
          <Ligne cle={t('contrats')} valeur={profil.contrats.map((c) => tc(`emploi.contrats.${c}`)).join(', ')} />
          <Ligne cle={t('villes')} valeur={profil.villes.join(', ')} />
          <Ligne cle={t('diplomes')} valeur={profil.diplomes.map((d) => `${d.intitule} (${d.etablissement}, ${d.annee})`).join(' · ')} />
          <Ligne cle={t('experiences')} valeur={profil.experiences.map((x) => `${x.poste} · ${x.entreprise}`).join(' · ')} />
          <Ligne cle={t('experiencesPratiques')} valeur={projetsDe(profil, 'experience').map((x) => x.titre).join(' · ')} />
          <Ligne cle={t('projets')} valeur={projetsDe(profil, 'projet').map((x) => x.titre).join(' · ')} />
          <Ligne cle={t('competences')} valeur={profil.competences.join(', ')} />
          <Ligne cle={t('outils')} valeur={(profil.outils ?? []).join(', ')} />
          <Ligne cle={t('langues')} valeur={profil.langues.map((l) => `${l.langue} (${tc(`emploi.niveauxLangue.${l.niveau}`)})`).join(', ')} />
          <Ligne cle={t('apropos')} valeur={profil.apropos} />
        </dl>
      </CarteSection>
      <CarteSection titre={t('documents')} aside={<span className="text-sm text-muted-foreground">{t('documentsAide')}</span>}>
        <div>
          {doc(profil.cvFichierId, profil.cvNom ?? t('cv'), t('cv'))}
          {profil.diplomes.map((d) => doc(d.fichierId, d.intitule, `${tc(`emploi.typesDiplome.${d.type}`)} · ${d.etablissement} · ${d.annee}`, d.type === 'diplome' ? GraduationCap : BadgeCheck))}
          {/* Les pièces du dossier du candidat (« Ajouter mes justificatifs », 2026-12-28). */}
          {(profil.justificatifs ?? []).map((j) => doc(j.fichierId, j.nom, t(`justificatifs.${j.categorie}`), j.categorie === 'identite' ? IdCard : j.categorie === 'diplome' ? GraduationCap : j.categorie === 'certificat' ? Award : BriefcaseBusiness))}
        </div>
      </CarteSection>
    </>
  )
}

/** Personne › Candidatures : les offres auxquelles elle a postulé, l'entreprise, la date, la mention et le statut. */
export function CandidaturesPersonne({ compteId }: { compteId: string }) {
  const etat = useEtatCandidature()
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'profilPro' })
  const candidatures = useCandidaturesCompte(compteId)
  const verifiee = useCandidatureVerifiee()
  const offres = useCollection('offres')
  const entreprises = useCollection('entreprises')
  return (
    <CarteSection titre={t('candidatures', { count: candidatures.length })}>
      {candidatures.length === 0 && <p className="text-sm text-muted-foreground">{t('aucuneCandidature')}</p>}
      <div>
        {candidatures.map((c) => {
          const o = offres.find((x) => x.id === c.offreId)
          const e = entreprises.find((x) => x.id === c.entrepriseId)
          return (
            <Rangee
              key={c.id}
              debut={<Pastille icone={BriefcaseBusiness} ton="bleu" carree />}
              titre={o?.titre ?? '—'}
              detail={[e?.nom, formaterDate(c.le, 'abregee'), c.motif && t('motif', { motif: c.motif })].filter(Boolean).join(' · ')}
              fin={
                <span className="flex flex-wrap gap-1.5">
                  {verifiee(c) && <BadgeVerifie />}
                  <BadgeCandidature etat={etat(c)} candidat />
                </span>
              }
            />
          )
        })}
      </div>
    </CarteSection>
  )
}
