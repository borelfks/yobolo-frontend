import type layoutFr from '@/app/layouts/locales/fr.json'
import type landingFr from '@/modules/landing/locales/fr.json'
import type authFr from '@/modules/compte/auth/locales/fr.json'
import type schoolsFr from '@/modules/ecole/etablissements/locales/fr.json'
import type drivingSchoolsFr from '@/modules/ecole/auto-ecoles/locales/fr.json'
import type reviewsFr from '@/modules/ecole/avis/locales/fr.json'
import type favoritesFr from '@/modules/compte/favoris/locales/fr.json'
import type proFr from '@/modules/ecole/espace-pro/locales/fr.json'
import type entrepriseFr from '@/modules/emploi/espace-entreprise/locales/fr.json'
import type candidatFr from '@/modules/emploi/candidat/locales/fr.json'
import type accueilFr from '@/modules/communaute/accueil/locales/fr.json'
import type espaceFr from '@/modules/compte/mon-espace/locales/fr.json'
import type pagesFr from '@/modules/pages/locales/fr.json'
import type consultationFr from '@/modules/consultation/consultants/locales/fr.json'
import type consultantFr from '@/modules/consultation/espace-consultant/locales/fr.json'
import type commonFr from '@/shared/locales/fr.json'
import type adminCadreFr from '@/app/layouts/admin/locales/fr.json'
import type adminVueEnsembleFr from '@/modules/admin/vue-d-ensemble/locales/fr.json'
import type adminStatistiquesFr from '@/modules/admin/statistiques/locales/fr.json'
import type adminUtilisateursFr from '@/modules/admin/utilisateurs/locales/fr.json'
import type adminModerationFr from '@/modules/admin/moderation/locales/fr.json'
import type adminSignalementsFr from '@/modules/admin/signalements/locales/fr.json'
import type adminAssistanceFr from '@/modules/admin/assistance/locales/fr.json'
import type adminConsultationsFr from '@/modules/admin/consultations/locales/fr.json'
import type adminReferentielsFr from '@/modules/admin/referentiels/locales/fr.json'
import type adminFonctionnalitesFr from '@/modules/admin/fonctionnalites/locales/fr.json'
import type adminEquipeFr from '@/modules/admin/equipe/locales/fr.json'
import type adminParametresFr from '@/modules/admin/parametres/locales/fr.json'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: {
      common: typeof commonFr
      layout: typeof layoutFr
      landing: typeof landingFr
      auth: typeof authFr
      schools: typeof schoolsFr
      'driving-schools': typeof drivingSchoolsFr
      reviews: typeof reviewsFr
      favorites: typeof favoritesFr
      pro: typeof proFr
      entreprise: typeof entrepriseFr
      candidat: typeof candidatFr
      accueil: typeof accueilFr
      espace: typeof espaceFr
      pages: typeof pagesFr
      consultation: typeof consultationFr
      consultant: typeof consultantFr
      'admin-cadre': typeof adminCadreFr
      'admin-vue-d-ensemble': typeof adminVueEnsembleFr
      'admin-statistiques': typeof adminStatistiquesFr
      'admin-utilisateurs': typeof adminUtilisateursFr
      'admin-moderation': typeof adminModerationFr
      'admin-signalements': typeof adminSignalementsFr
      'admin-assistance': typeof adminAssistanceFr
      'admin-consultations': typeof adminConsultationsFr
      'admin-referentiels': typeof adminReferentielsFr
      'admin-fonctionnalites': typeof adminFonctionnalitesFr
      'admin-equipe': typeof adminEquipeFr
      'admin-parametres': typeof adminParametresFr
    }
  }
}
