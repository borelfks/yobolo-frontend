import i18next from '@/i18n'
import { startData } from '@/modules/admin/donnees'
import adminCadreFr from '@/app/layouts/admin/locales/fr.json'
import adminCadreEn from '@/app/layouts/admin/locales/en.json'
import adminAuthFr from '@/modules/admin/auth/locales/fr.json'
import adminAuthEn from '@/modules/admin/auth/locales/en.json'
import adminVueEnsembleFr from '@/modules/admin/vue-d-ensemble/locales/fr.json'
import adminVueEnsembleEn from '@/modules/admin/vue-d-ensemble/locales/en.json'
import adminStatistiquesFr from '@/modules/admin/statistiques/locales/fr.json'
import adminStatistiquesEn from '@/modules/admin/statistiques/locales/en.json'
import adminUtilisateursFr from '@/modules/admin/utilisateurs/locales/fr.json'
import adminUtilisateursEn from '@/modules/admin/utilisateurs/locales/en.json'
import adminModerationFr from '@/modules/admin/moderation/locales/fr.json'
import adminModerationEn from '@/modules/admin/moderation/locales/en.json'
import adminSignalementsFr from '@/modules/admin/signalements/locales/fr.json'
import adminSignalementsEn from '@/modules/admin/signalements/locales/en.json'
import adminAssistanceFr from '@/modules/admin/assistance/locales/fr.json'
import adminAssistanceEn from '@/modules/admin/assistance/locales/en.json'
import adminReferentielsFr from '@/modules/admin/referentiels/locales/fr.json'
import adminReferentielsEn from '@/modules/admin/referentiels/locales/en.json'
import adminFonctionnalitesFr from '@/modules/admin/fonctionnalites/locales/fr.json'
import adminFonctionnalitesEn from '@/modules/admin/fonctionnalites/locales/en.json'
import adminEquipeFr from '@/modules/admin/equipe/locales/fr.json'
import adminEquipeEn from '@/modules/admin/equipe/locales/en.json'
import adminParametresFr from '@/modules/admin/parametres/locales/fr.json'
import adminParametresEn from '@/modules/admin/parametres/locales/en.json'

/*
 * La préparation de l'administration (/admin) : ses textes (espaces « admin-… »)
 * et ses données ne sont chargés qu'à son ouverture, pour que le site public ne
 * les télécharge jamais.
 */

const TEXTES = {
  fr: {
  'admin-cadre': adminCadreFr,
  'admin-auth': adminAuthFr,
  'admin-vue-d-ensemble': adminVueEnsembleFr,
  'admin-statistiques': adminStatistiquesFr,
  'admin-utilisateurs': adminUtilisateursFr,
  'admin-moderation': adminModerationFr,
  'admin-signalements': adminSignalementsFr,
  'admin-assistance': adminAssistanceFr,
  'admin-referentiels': adminReferentielsFr,
  'admin-fonctionnalites': adminFonctionnalitesFr,
  'admin-equipe': adminEquipeFr,
  'admin-parametres': adminParametresFr,
  },
  en: {
  'admin-cadre': adminCadreEn,
  'admin-auth': adminAuthEn,
  'admin-vue-d-ensemble': adminVueEnsembleEn,
  'admin-statistiques': adminStatistiquesEn,
  'admin-utilisateurs': adminUtilisateursEn,
  'admin-moderation': adminModerationEn,
  'admin-signalements': adminSignalementsEn,
  'admin-assistance': adminAssistanceEn,
  'admin-referentiels': adminReferentielsEn,
  'admin-fonctionnalites': adminFonctionnalitesEn,
  'admin-equipe': adminEquipeEn,
  'admin-parametres': adminParametresEn,
  },
} as const

/** Ajoute les textes de l'admin (une seule fois) et lance le chargement de ses données. */
export function preparerAdmin() {
  for (const langue of ['fr', 'en'] as const) {
    for (const [espace, textes] of Object.entries(TEXTES[langue])) {
      if (!i18next.hasResourceBundle(langue, espace)) i18next.addResourceBundle(langue, espace, textes)
    }
  }
  void startData()
}
