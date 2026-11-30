import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { data, useCollection, useCollectionWhenReady } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { conversationDe, estSalutation, meilleureReponse } from '@/modules/pages/assistanceChat'
import { QUESTIONS_AIDE } from '@/modules/pages/pagesContenu'
import { load, save } from '@/shared/utils/storage'

/** Le temps que « quelqu'un écrive » avant la réponse (presque rien si l'on a demandé moins d'animations). */
const delaiDeReponse = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 1100)
const attendre = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms))
const maintenant = () => new Date().toISOString()

/** Le nombre de réponses de l'équipe pas encore lues (pastille rouge de la bulle) ; ne fait pas attendre le cadre. */
export function useNonLusAide() {
  const { account } = useSession()
  const conversation = conversationDe(account?.id)
  return useCollectionWhenReady('messagesAssistance').filter((m) => m.conversation === conversation && m.auteur === 'equipe' && !m.lu).length
}

/**
 * La conversation de la bulle d'aide : les messages (depuis la « nouvelle
 * conversation », ou tous avec l'historique), « en train d'écrire »,
 * envoyer une question (réponse tout de suite si une question fréquente
 * correspond, sinon la demande part à l'équipe), poser une question
 * fréquente, demander l'équipe, laisser un contact (visiteur), marquer les
 * réponses de l'équipe comme lues.
 */
export function useConversationAide(chemin: string) {
  const { t } = useTranslation('pages')
  const { account } = useSession()
  const conversation = conversationDe(account?.id)
  const [debut, setDebut] = useState(() => load<string>(`aide-debut:${conversation}`, ''))
  const [historique, setHistorique] = useState(false)
  const tous = useCollection('messagesAssistance')
    .filter((m) => m.conversation === conversation)
    .sort((a, b) => a.le.localeCompare(b.le))
  const messages = historique ? tous : tous.filter((m) => m.le >= debut || (m.auteur === 'equipe' && !m.lu))
  const demandes = useCollection('demandesAssistance').filter((d) => d.conversation === conversation)
  const [ecrit, setEcrit] = useState(false)
  // Après « Parler à un membre de l'équipe », la prochaine question part à l'équipe sans chercher dans l'aide.
  const [versEquipe, setVersEquipe] = useState(false)
  // Le dernier message de l'assistant, à dérouler lettre à lettre.
  const [aDerouler, setADerouler] = useState<string | null>(null)
  const faq = QUESTIONS_AIDE.map((q) => ({ id: q.id, question: t(`aide.faq.${q.id}.q`), reponse: t(`aide.faq.${q.id}.r`) }))
  // Un visiteur dont une question attend l'équipe sans moyen de le prévenir.
  const contactManquant = !account && demandes.some((d) => d.statut !== 'Traitée' && !d.contact)

  const ecrire = (auteur: 'moi' | 'assistant', texte: string) => data.create('messagesAssistance', { conversation, auteur, texte, le: maintenant() }, 'msg')
  const repondre = async (texte: string) => {
    const m = await ecrire('assistant', texte)
    setADerouler(m.id)
  }
  /** La question, puis « YIBOLO écrit… », puis la réponse. */
  const echange = async (question: string, reponse: () => Promise<string>) => {
    if (ecrit) return
    await ecrire('moi', question)
    setEcrit(true)
    try {
      await attendre(delaiDeReponse())
      await repondre(await reponse())
    } finally {
      setEcrit(false)
    }
  }
  /** La demande part à l'équipe YIBOLO (table `demandesAssistance`, vue dans l'administration). */
  const confierAEquipe = async (question: string) => {
    await data.create(
      'demandesAssistance',
      { compteId: account?.id ?? '', nom: account?.name, contact: account?.identifiant, sujet: t('bulle.chat.sujet', { lng: 'fr' }), message: question, envoyeeLe: maintenant(), statut: 'Envoyée', page: chemin, conversation },
      'demande',
    )
    return account ? t('bulle.chat.equipe') : t('bulle.chat.equipeVisiteur')
  }

  const envoyer = (texte: string) => {
    const question = texte.trim()
    if (!question) return Promise.resolve()
    if (versEquipe) {
      setVersEquipe(false)
      return echange(question, () => confierAEquipe(question))
    }
    return echange(question, async () => {
      if (estSalutation(question)) return t('bulle.chat.salutation')
      return meilleureReponse(question, faq)?.reponse ?? confierAEquipe(question)
    })
  }
  /** Une question fréquente choisie dans le menu : sa réponse, sans chercher. */
  const poserFaq = (id: (typeof QUESTIONS_AIDE)[number]['id']) => echange(t(`aide.faq.${id}.q`), async () => t(`aide.faq.${id}.r`))
  /** « Parler à un membre de l'équipe » : l'assistant invite à écrire la question. */
  const parlerEquipe = () => echange(t('bulle.menu.equipe'), async () => {
    setVersEquipe(true)
    return t('bulle.chat.ecrivezEquipe')
  })

  /** Le visiteur laisse son e-mail ou son téléphone : il est ajouté à ses demandes en attente. */
  const laisserContact = async (contact: string) => {
    await Promise.all(demandes.filter((d) => !d.contact).map((d) => data.update('demandesAssistance', d.id, { contact })))
    await repondre(t('bulle.chat.contactMerci', { contact }))
  }

  /** « Nouvelle conversation » : on repart de zéro (les anciens messages restent dans l'historique). */
  const nouvelleConversation = () => {
    const d = maintenant()
    save(`aide-debut:${conversation}`, d)
    setDebut(d)
    setHistorique(false)
    setVersEquipe(false)
    setADerouler(null)
  }

  /** Les réponses de l'équipe sont lues (bulle ouverte). */
  const marquerLu = () => Promise.all(tous.filter((m) => m.auteur === 'equipe' && !m.lu).map((m) => data.update('messagesAssistance', m.id, { lu: true })))

  return {
    messages,
    ecrit,
    aDerouler,
    finDeroulement: () => setADerouler(null),
    envoyer,
    poserFaq,
    parlerEquipe,
    contactManquant,
    laisserContact,
    nouvelleConversation,
    historique,
    basculerHistorique: () => setHistorique((h) => !h),
    aDesAnciens: tous.length > messages.length,
    marquerLu,
  }
}
