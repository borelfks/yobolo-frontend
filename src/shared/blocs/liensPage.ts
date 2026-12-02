import { createLink } from '@tanstack/react-router'
import { AncreTuile } from './Cartes'
import { AncreFil, AncreOnglet } from './EntetePage'

/** Une étape du fil d'Ariane (lien typé). La dernière : `activeOptions={{ exact: true }}` la marque « page actuelle ». */
export const ElementFil = createLink(AncreFil)

/** Un onglet dans l'adresse (lien typé, souligné en bleu quand il est ouvert). Toujours `activeOptions={{ exact: true }}`. */
export const OngletLien = createLink(AncreOnglet)

/** Une tuile cliquable (lien typé) : `<TuileLien to="…"><TuileChiffre … /></TuileLien>`. */
export const TuileLien = createLink(AncreTuile)
