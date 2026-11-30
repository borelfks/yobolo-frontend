import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { data, useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { conversationDe, estSalutation, meilleureReponse } from '@/modules/pages/assistanceChat'
import { QUESTIONS_AIDE } from '@/modules/pages/pagesContenu'
import { load, save } from '@/shared/utils/storage'

/** Le temps que « quelqu'un écrive » avant la réponse (presque rien si l'on a demandé moins d'animations). */
const delaiDeReponse = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 1100)
const attendre = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms))
const maintenant = () => new Date().toISOString()

/**
 * La conversation de la bulle d'aide : les messages (depuis la « nouvelle
 * conversation », ou tous avec l'historique), « en train d'écrire »,
 * envoyer une question (réponse tout de suite si une question fréquente
 * correspond ; sinon l'assistant propose d'écrire à l'assistance YIBOLO),
 * poser une question fréquente.
 */
export function useConversationAide() {
  const { t } = useTranslation('pages')
  const { account } = useSession()
  const conversation = conversationDe(account?.id)
  const [debut, setDebut] = useState(() => load<string>(`aide-debut:${conversation}`, ''))
  const [historique, setHistorique] = useState(false)
  const tous = useCollection('messagesAssistance')
    .filter((m) => m.conversation === conversation)
    .sort((a, b) => a.le.localeCompare(b.le))
  const messages = historique ? tous : tous.filter((m) => m.le >= debut)
  const [ecrit, setEcrit] = useState(false)
  // Le dernier message de l'assistant, à dérouler lettre à lettre.
  const [aDerouler, setADerouler] = useState<string | null>(null)
  const faq = QUESTIONS_AIDE.map((q) => ({ id: q.id, question: t(`aide.faq.${q.id}.q`), reponse: t(`aide.faq.${q.id}.r`) }))

  /** La question, puis « YIBOLO écrit… », puis la réponse (ou, sans réponse, l'invitation à écrire à l'assistance). */
  const echange = async (question: string, reponse: () => string | null) => {
    if (ecrit) return
    await data.create('messagesAssistance', { conversation, auteur: 'moi', texte: question, le: maintenant() }, 'msg')
    setEcrit(true)
    try {
      await attendre(delaiDeReponse())
      const texte = reponse()
      const m = await data.create('messagesAssistance', { conversation, auteur: 'assistant', texte: texte ?? t('bulle.chat.inconnu'), le: maintenant(), ...(texte ? {} : { question }) }, 'msg')
      setADerouler(m.id)
    } finally {
      setEcrit(false)
    }
  }

  const envoyer = (texte: string) => {
    const question = texte.trim()
    if (!question) return Promise.resolve()
    return echange(question, () => (estSalutation(question) ? t('bulle.chat.salutation') : (meilleureReponse(question, faq)?.reponse ?? null)))
  }
  /** Une question fréquente choisie dans le menu : sa réponse, sans chercher. */
  const poserFaq = (id: (typeof QUESTIONS_AIDE)[number]['id']) => echange(t(`aide.faq.${id}.q`), () => t(`aide.faq.${id}.r`))

  /** « Nouvelle conversation » : on repart de zéro (les anciens messages restent dans l'historique). */
  const nouvelleConversation = () => {
    const d = maintenant()
    save(`aide-debut:${conversation}`, d)
    setDebut(d)
    setHistorique(false)
    setADerouler(null)
  }

  return {
    messages,
    ecrit,
    aDerouler,
    finDeroulement: () => setADerouler(null),
    envoyer,
    poserFaq,
    nouvelleConversation,
    historique,
    basculerHistorique: () => setHistorique((h) => !h),
    aDesAnciens: tous.length > messages.length,
  }
}
