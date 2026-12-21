import { Award, BookOpen, Briefcase, Building2, CalendarDays, Car, Dumbbell, FlaskConical, GraduationCap, Images, Presentation, TrafficCone, Users, UtensilsCrossed, Wrench, type LucideIcon } from 'lucide-react'

/**
 * L'icône d'un album de la galerie (maquette « Galerie de l'établissement ») :
 * d'après son titre (liste tenue par l'admin, Référentiels › Galerie). Un
 * titre inconnu : des photos.
 */
const REGLES: { motif: RegExp; icone: LucideIcon }[] = [
  { motif: /campus|batiment|locaux/, icone: Building2 },
  { motif: /salle|code/, icone: Presentation },
  { motif: /laboratoire/, icone: FlaskConical },
  { motif: /bibliotheque/, icone: BookOpen },
  { motif: /vehicule/, icone: Car },
  { motif: /piste|conduite/, icone: TrafficCone },
  { motif: /atelier|travaux pratiques/, icone: Wrench },
  { motif: /diplome|examen|reussite/, icone: Award },
  { motif: /equipe|pedagog/, icone: GraduationCap },
  { motif: /evenement/, icone: CalendarDays },
  { motif: /stage|entreprise/, icone: Briefcase },
  { motif: /sport|loisir/, icone: Dumbbell },
  { motif: /restauration|hebergement/, icone: UtensilsCrossed },
  { motif: /vie etudiante|moniteur|apprenant/, icone: Users },
]

export function iconeAlbum(nom: string): LucideIcon {
  const texte = nom.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  return REGLES.find((r) => r.motif.test(texte))?.icone ?? Images
}
