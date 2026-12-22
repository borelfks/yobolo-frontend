import { useTranslation } from 'react-i18next'
import { useAutoEcoles, useConsultants, useEtablissements, useFormations, useOffresResumees, usePermisCatalogue } from '@/data/hooks'
import type { FavoriteKind, PermisCode } from '@/shared/types'
import { fcfa } from '@/shared/utils/format'

/** Ce que montre la fenêtre « Ajouter aux favoris » d'un élément (maquette, page 44) : sa photo (ou le logo de l'entreprise), son nom, qui le propose, où, et son prix s'il en a un. */
export type ApercuFavori = {
  image?: string
  logo?: string
  titre: string
  qui?: string
  lieu?: string
  prix?: string
}

/**
 * Le résumé d'un élément qu'on garde en favori : une formation, un
 * établissement, une auto-école, un permis, une offre d'emploi, un consultant
 * ou une formation d'un consultant ; `null` s'il n'existe plus. Tout vient de
 * la base (photo, nom, lieu, prix de l'auto-école, prix de départ du
 * consultant).
 */
export function useApercuFavori(id: string, kind: FavoriteKind): ApercuFavori | null {
  const { t } = useTranslation()
  const formations = useFormations()
  const etablissements = useEtablissements()
  const autoEcoles = useAutoEcoles()
  const permis = usePermisCatalogue()
  const offres = useOffresResumees({ fermees: true })
  const consultants = useConsultants()
  const lieu = (ville?: string, quartier?: string) => [ville, quartier].filter(Boolean).join(' – ') || undefined
  switch (kind) {
    case 'formation': {
      const f = formations.find((x) => x.id === id)
      if (!f) return null
      const e = etablissements.find((x) => x.id === f.etablissementId)
      return {
        image: f.image,
        titre: f.nom,
        qui: e?.nom,
        lieu: lieu(e?.ville, e?.quartier),
      }
    }
    case 'etablissement': {
      const e = etablissements.find((x) => x.id === id)
      return e
        ? {
            image: e.image,
            titre: e.nom,
            qui: e.type,
            lieu: lieu(e.ville, e.quartier),
          }
        : null
    }
    case 'auto-ecole': {
      const a = autoEcoles.find((x) => x.id === id)
      return a
        ? {
            image: a.image,
            titre: a.nom,
            qui: t('favorites.apercu.autoEcole'),
            lieu: lieu(a.ville, a.quartier),
          }
        : null
    }
    case 'permis': {
      const [aeId, code] = id.split(':')
      const a = autoEcoles.find((x) => x.id === aeId)
      const p = permis[code as PermisCode]
      if (!a || !p) return null
      const prix = a.tarifs[p.code]
      return {
        image: p.image,
        titre: t('favorites.apercu.permis', { code: p.code, nom: p.nom }),
        qui: a.nom,
        lieu: lieu(a.ville, a.quartier),
        prix: prix ? fcfa(prix) : undefined,
      }
    }
    case 'offre': {
      const o = offres.find((x) => x.id === id)
      return o
        ? {
            logo: o.entreprise.logo,
            titre: o.titre,
            qui: o.entreprise.nom,
            lieu: o.ville,
          }
        : null
    }
    case 'consultant': {
      const c = consultants.find((x) => x.id === id)
      return c
        ? {
            image: c.photo || undefined,
            titre: c.nom,
            qui: c.titre,
            lieu: c.ville,
            prix: c.prixMin ? t('favorites.apercu.aPartirDe', { prix: fcfa(c.prixMin) }) : undefined,
          }
        : null
    }
    case 'formationConsultant': {
      const c = consultants.find((x) => x.services.some((s) => s.id === id))
      const s = c?.services.find((x) => x.id === id)
      if (!c || !s) return null
      return {
        titre: s.titre,
        qui: c.nom,
        lieu: c.ville,
        prix: s.tarif ? t('favorites.apercu.aPartirDe', { prix: fcfa(s.tarif) }) : undefined,
      }
    }
  }
}
