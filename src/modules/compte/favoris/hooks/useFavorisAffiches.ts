import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, useCollection } from '@/data'
import { prochaineSession } from '@/shared/utils/formations'
import { nomsDesDomaines, useAutoEcoles, useConsultants, useDomainesExpertise, useEnregistrements, useEtablissements, useExperts, useFormations, useOffresResumees, usePermisCatalogue, usePublications } from '@/data/hooks'
import { ecoleUrl, formationUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useFavorites } from '@/shared/hooks/useFavorites'
import type { ModeCours, PermisCode } from '@/shared/types'
import { fcfa, num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { texteBrut } from '@/shared/utils/texteEnrichi'
import { vignetteDe } from '@/shared/utils/publications'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'

/** Les filtres de « Mes favoris » (canevas : Tous les favoris, Consultants, Formations, Établissements, Offres, Publications). */
export type FiltreFavoris = 'tous' | 'consultants' | 'formations' | 'etablissements' | 'offres' | 'publications'
export const FILTRES_FAVORIS: FiltreFavoris[] = ['tous', 'consultants', 'formations', 'etablissements', 'offres', 'publications']

type Genre = Exclude<FiltreFavoris, 'tous'>

/** Une ligne de « Mes favoris », prête à afficher. */
export type FavoriAffiche = {
  cle: string
  genre: Genre
  badge: string
  dossier: string
  verifie: boolean
  image?: string
  /** Sans photo : le nom dont les initiales font la vignette (une entreprise). */
  logo?: string
  /** Le logo de l'entreprise, posé au centre de la vignette. */
  logoImage?: string
  titre: string
  sous: string
  details: string
  action: string
  vers: string
  /** Un consultant gardé : son identifiant (« Comparer mes consultants »). */
  consultantId?: string
  retirer: () => void
}

/** « il y a 2 j » (moins d'une semaine), sinon la date. */
const quand = (date: string) => dateRelative(date, { unite: 'day' })

const MODES: Record<ModeCours, 'jour' | 'soir' | 'jourSoir'> = { Jour: 'jour', Soir: 'soir', 'Jour & Soir': 'jourSoir' }

/** Le titre d'une publication : son titre, sinon la première ligne de son texte. */
const premiereLigne = (texte: string, titre?: string) => (titre?.trim() || texteBrut(texte).trim().split('\n')[0] || '').trim()

/**
 * Les favoris du compte, dans l'ordre du canevas : formations et permis,
 * établissements et auto-écoles (table `favoris`), puis les publications
 * enregistrées sur l'accueil (table `enregistrements`). Chaque ligne sait se
 * retirer. Les chiffres (note, nombre de formations) sont calculés.
 */
export function useFavorisAffiches() {
  const { t } = useTranslation('favorites')
  const { account } = useSession()
  const { favorites, remove, clear } = useFavorites()
  const enregistrees = useEnregistrements(account?.id)
  const formations = useFormations()
  const etablissements = useEtablissements()
  const autoEcoles = useAutoEcoles()
  const permis = usePermisCatalogue()
  const publications = usePublications()
  const experts = useExperts()
  const domaines = useDomainesExpertise()
  const offres = useOffresResumees({ fermees: true })
  const consultants = useConsultants()
  const sessions = useCollection('sessionsFormation')
  const inscriptions = useCollection('inscriptionsFormation')
  const [maintenant] = useState(() => new Date())
  const { contrat } = useLibellesEmploi()

  const dossier = (folder: string) => (folder === 'Mes formations' ? t('dossiers.formations') : folder === 'Mes établissements' ? t('dossiers.etablissements') : folder === 'À comparer' ? t('dossiers.comparer') : folder)
  const note = (n: number, avis: number) => (avis > 0 ? t('ligne.note', { note: num(n), count: avis }) : t('ligne.sansAvis'))

  const lignes: FavoriAffiche[] = []
  for (const fav of favorites) {
    const commun = { cle: `${fav.kind}-${fav.id}`, dossier: dossier(fav.folder), retirer: () => remove(fav.id) }
    if (fav.kind === 'consultant') {
      // Un consultant (vérifié par YIBOLO : un consultant retiré du site disparaît de la liste).
      const c = consultants.find((x) => x.id === fav.id)
      if (!c) continue
      lignes.push({
        ...commun,
        genre: 'consultants',
        badge: t('badges.consultant'),
        verifie: false,
        image: c.photo || undefined,
        logo: c.nom,
        titre: c.nom,
        sous: [c.titre, c.ville].filter(Boolean).join(' · '),
        // « Mes favoris » garde le prix de départ (décision du 2026-12-10).
        details: [c.domainesNoms.join(', '), c.prixMin ? t('ligne.aPartirDe', { prix: fcfa(c.prixMin) }) : undefined].filter(Boolean).join(' · '),
        action: t('ligne.voirProfil'),
        vers: ROUTES.consultant(c.id),
        consultantId: c.id,
      })
    } else if (fav.kind === 'formationConsultant') {
      const c = consultants.find((x) => x.services.some((s) => s.id === fav.id))
      const s = c?.services.find((x) => x.id === fav.id)
      if (!c || !s) continue
      lignes.push({
        ...commun,
        genre: 'consultants',
        badge: t('badges.formationConsultant'),
        verifie: false,
        logo: s.titre,
        titre: s.titre,
        sous: `${c.nom} · ${c.ville}`,
        // La prochaine session où s'inscrire (prix d'une place), sinon le prix d'une place de la formation.
        details: (() => {
          const prochaine = prochaineSession(s.id, sessions, inscriptions, maintenant)
          if (prochaine) return prochaine.prix > 0 ? t('ligne.prochaineSession', { quand: formaterDate(prochaine.quand, 'abregee'), prix: fcfa(prochaine.prix) }) : t('ligne.prochaineSessionGratuite', { quand: formaterDate(prochaine.quand, 'abregee') })
          if (s.tarif === 0) return t('ligne.gratuite')
          return s.tarif !== undefined && s.tarification !== 'devis' ? t('ligne.prixPlace', { prix: fcfa(s.tarif) }) : t('ligne.surDevis')
        })(),
        action: t('ligne.voirDetails'),
        vers: ROUTES.formationConsultant(s.id),
      })
    } else if (fav.kind === 'formation') {
      const f = formations.find((x) => x.id === fav.id)
      if (!f) continue
      const e = etablissements.find((x) => x.id === f.etablissementId)
      lignes.push({
        ...commun,
        genre: 'formations',
        badge: t('badges.formation'),
        verifie: false,
        image: fav.vignette ?? f.image,
        titre: f.nom,
        sous: e ? `${e.nom} · ${e.ville}` : '',
        details: [f.diplome, t('ligne.mois', { count: f.dureeMois }), t(`ligne.modes.${MODES[f.mode]}`)].filter(Boolean).join(' · '),
        action: t('ligne.voirDetails'),
        vers: formationUrl(f),
      })
    } else if (fav.kind === 'permis') {
      const [aeId, code] = fav.id.split(':')
      const a = autoEcoles.find((x) => x.id === aeId)
      const p = permis[code as PermisCode]
      if (!a || !p) continue
      lignes.push({
        ...commun,
        genre: 'formations',
        badge: t('badges.formation'),
        verifie: false,
        image: fav.vignette ?? p.image,
        titre: t('ligne.permis', { code: p.code, nom: p.nom }),
        sous: `${a.nom} · ${a.ville}`,
        details: [p.duree, a.tarifs[p.code] ? fcfa(a.tarifs[p.code]!) : undefined].filter(Boolean).join(' · '),
        action: t('ligne.voirDetails'),
        vers: ROUTES.license(a.id, p.code),
      })
    } else if (fav.kind === 'etablissement') {
      const e = etablissements.find((x) => x.id === fav.id)
      if (!e) continue
      lignes.push({
        ...commun,
        genre: 'etablissements',
        badge: t('badges.etablissement'),
        verifie: true,
        image: fav.vignette ?? e.image,
        titre: e.nom,
        sous: `${e.type} · ${[e.ville, e.quartier].filter(Boolean).join(', ')}`,
        details: `${note(e.note, e.avis)} · ${t('ligne.formations', { count: e.formations })}`,
        action: t('ligne.voirEtablissement'),
        vers: ecoleUrl(e),
      })
    } else if (fav.kind === 'offre') {
      const o = offres.find((x) => x.id === fav.id)
      if (!o) continue
      lignes.push({
        ...commun,
        genre: 'offres',
        badge: t('badges.offre'),
        dossier: contrat(o),
        verifie: false,
        // Le logo de l'entreprise ; sans logo, ses initiales.
        logo: o.entreprise.nom,
        logoImage: o.entreprise.logo,
        titre: o.titre,
        sous: `${o.entreprise.nom} · ${o.ville}`,
        details: o.etat === 'fermee' ? t('ligne.fermee') : t('ligne.limite', { date: formaterDate(o.dateLimite, 'moyenne') }),
        action: t('ligne.voirOffre'),
        vers: ROUTES.offre(o.id),
      })
    } else {
      const a = autoEcoles.find((x) => x.id === fav.id)
      if (!a) continue
      lignes.push({
        ...commun,
        genre: 'etablissements',
        badge: t('badges.etablissement'),
        verifie: false,
        image: fav.vignette ?? a.image,
        titre: a.nom,
        sous: `${t('ligne.autoEcole')} · ${[a.ville, a.quartier].filter(Boolean).join(', ')}`,
        details: note(a.note, a.avis),
        action: t('ligne.voirEtablissement'),
        vers: ROUTES.drivingSchool(a.id),
      })
    }
  }
  // Les consultants d'abord, puis les formations, les établissements, les offres (ordre du canevas).
  const rang = { consultants: 0, formations: 1, etablissements: 2, offres: 3, publications: 4 } as const
  // Dans « Consultants » : les consultants, puis leurs formations.
  const formationDeConsultant = (l: FavoriAffiche) => (l.cle.startsWith('formationConsultant-') ? 1 : 0)
  lignes.sort((a, b) => rang[a.genre] - rang[b.genre] || formationDeConsultant(a) - formationDeConsultant(b))

  const retirerPublication = async (id: string) => {
    try {
      await data.remove('enregistrements', id)
      toast(t('publicationRetiree'))
    } catch {
      toast.error(t('echec'))
    }
  }
  for (const e of enregistrees) {
    const p = publications.find((x) => x.id === e.publicationId)
    if (!p) continue
    const expert = experts.find((x) => x.id === p.auteurId)
    const domaine = nomsDesDomaines(domaines, expert?.domaines ?? p.domaines.slice(0, 1)).join(', ')
    lignes.push({
      cle: `publication-${e.id}`,
      genre: 'publications',
      badge: t('badges.publication'),
      dossier: t('dossiers.enregistree'),
      verifie: false,
      image: vignetteDe(p),
      titre: premiereLigne(p.texte, p.titre),
      sous: [expert?.nom, domaine].filter(Boolean).join(' · '),
      details: t('ligne.publiee', { quand: quand(p.publieeLe) }),
      action: t('ligne.lire'),
      vers: ROUTES.publication(p.id),
      retirer: () => void retirerPublication(e.id),
    })
  }

  return {
    lignes,
    nombre: (filtre: FiltreFavoris) => lignes.filter((l) => filtre === 'tous' || l.genre === filtre).length,
    /** « Tout supprimer » : les favoris et les publications enregistrées. */
    toutSupprimer: async () => {
      clear()
      try {
        await Promise.all(enregistrees.map((e) => data.remove('enregistrements', e.id)))
      } catch {
        toast.error(t('echec'))
      }
    },
  }
}
