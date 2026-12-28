// Texts shared by several components (header, footer, cards, sections).
// Texts used by a single page live in that page, in the same shape:
// `const copy = { fr, en, tr }[Astro.locals.lang]`.
// English and Turkish are translations of the French reference copy
// (docs/04-contenu.md); keep the three in step.
import type { Lang } from "./config";

const fr = {
  skipLink: "Aller au contenu",
  homeLabel: "umut. — accueil",
  nav: { methode: "Méthode", programmes: "Services", avis: "Avis", aPropos: "À propos" },
  mainNavLabel: "Navigation principale",
  booking: "Demander un rendez-vous",
  /** Mobile header button: short */
  bookingShort: "RDV",
  /** Prefilled WhatsApp message */
  whatsappText: "Bonjour Umut, je viens de votre site et j'aimerais en savoir plus sur le coaching.",
  direct: { label: "contact direct", whatsapp: "WhatsApp", phone: "Téléphone", email: "E-mail", write: "Écrire sur WhatsApp" },
  menu: { open: "Ouvrir le menu", close: "Fermer le menu", label: "Menu" },
  language: { label: "Langue", choose: "Choisir la langue" },
  footer: {
    label: "Pied de page",
    contact: "Contact",
    pages: "Pages",
    socials: "Réseaux",
    legal: "Mentions légales",
    privacy: "Confidentialité",
    madeBy: "Site web développé par",
    newTab: "nouvel onglet",
  },
  sectionLabels: {
    methode: "méthode",
    programmes: "services",
    resultats: "avis",
    aPropos: "à propos",
    questions: "questions",
    nextStep: "prochaine étape",
  },
  hero: {
    kicker: "Umut Paçal · FR / TR / EN",
    /** Second line of the <h1>, under the slogan: says what and how (audit C2) */
    subtitle: "Coach musculation, en salle et en ligne.",
    words: ["Mesurer.", "Ajuster.", "Progresser."],
    /** Around the area served (src/data/site.ts › city) */
    lead: {
      before: "Je vous accompagne en salle (",
      after:
        ") et en ligne, à votre rythme. On fait le point ensemble, je vous prépare un programme qui vous ressemble, et on avance semaine après semaine.",
    },
    seePrograms: "voir les services",
    caption: "fig. 01 — umut. · hors salle",
    facts: [
      { value: "12", unit: "sem.", label: "un programme rien que pour vous" },
      { value: "1", unit: "/ mois", label: "séance ensemble en salle" },
      { value: "24", unit: "h", label: "pour vous répondre" },
      { value: "3", unit: "langues", label: "français · english · türkçe" },
    ],
    role: "Personal Trainer certifié",
  },
  method: {
    title: "Avancer ensemble, pas à pas.",
    steps: [
      {
        title: "Mesurer",
        text: "On commence par faire connaissance : vos objectifs, votre parcours, quelques mesures, et une photo de départ seulement si vous en avez envie.",
      },
      {
        title: "Ajuster",
        text: "Je vous prépare un programme rien que pour vous, et on l'adapte chaque semaine selon vos sensations, votre récupération et vos progrès.",
      },
      {
        title: "Progresser",
        text: "On garde une trace de vos séances pour voir le chemin parcouru, et on décide ensemble de la suite. Chaque progrès compte.",
      },
    ],
    more: "découvrir ma façon de coacher",
  },
  programs: {
    title: "Trouvez la formule qui vous convient.",
    lead: "Chaque offre commence par un bilan de départ.",
    empty: "Offres [À CONFIRMER]",
    all: "voir le détail des services",
    forWho: "pour qui",
    formatLabel: "format",
    duration: "durée",
    included: "Ce qui est inclus",
  },
  results: { title: "Ce qu'ils en disent.", photoOf: (name: string) => `Photo de ${name}`, before: "avant", after: "après" },
  metricsLabel: "Chiffres clés",
  about: {
    defaultTitle: "Pourquoi suis-je devenu coach\u202f?",
    /** Umut's own text (D31), used while the API has none */
    defaultText: [
      "Mon parcours dans le bodybuilding m'a appris que construire un meilleur physique ne se résume pas à soulever des poids. C'est aussi une question de discipline, de patience, de régularité et de volonté de devenir une meilleure version de soi-même.",
      "Je suis devenu coach parce que je souhaite accompagner les autres dans ce parcours, en leur apportant les conseils, la structure et le soutien dont ils ont besoin.",
      "Je crois que chaque personne est différente, avec ses propres objectifs, besoins et limites. C'est pourquoi je privilégie un accompagnement personnalisé plutôt que des solutions toutes faites.",
      "Mon objectif n'est pas simplement d'aider les personnes à transformer leur physique, mais aussi à développer des habitudes durables, gagner en confiance, comprendre leur entraînement et obtenir des résultats sur le long terme.",
      "Pas de raccourcis. Pas de promesses irréalistes. Juste un objectif clair, de la régularité et des progrès durables.",
      "Build with Purpose.",
    ].join("\n\n"),
    specialties: "Spécialités",
    more: "en savoir plus",
    caption: "fig. 02 — portrait",
    photoAlt: "Umut à la salle",
  },
  faq: { title: "Vos questions, mes réponses." },
  cta: { title: "Envie de commencer ? Parlons de vos objectifs autour d'une première séance.", ask: "me poser une question" },
  card: { seeDetail: "voir le détail", seeDetailOf: (title: string) => `Voir le détail : ${title}` },
  status: { new: "Nouveau", available: "Places dispo", few: "Dernières places", full: "Complet" },
  recommended: "Recommandé",
  formats: { salle: "en salle", "en-ligne": "en ligne", hybride: "salle + en ligne" },
  price: { from: "dès", vat: "TVA", unknown: "[À CONFIRMER]" },
  heroPhotoAlt: "Umut, coach musculation",
};

export type Dict = typeof fr;

const en: Dict = {
  skipLink: "Skip to content",
  homeLabel: "umut. — home",
  nav: { methode: "Method", programmes: "Services", avis: "Reviews", aPropos: "About" },
  mainNavLabel: "Main navigation",
  booking: "Request a session",
  bookingShort: "Book",
  whatsappText: "Hi Umut, I found your website and would like to know more about the coaching.",
  direct: { label: "direct contact", whatsapp: "WhatsApp", phone: "Phone", email: "Email", write: "Message on WhatsApp" },
  menu: { open: "Open the menu", close: "Close the menu", label: "Menu" },
  language: { label: "Language", choose: "Choose the language" },
  footer: {
    label: "Footer",
    contact: "Contact",
    pages: "Pages",
    socials: "Social",
    legal: "Legal notice",
    privacy: "Privacy",
    madeBy: "Website developed by",
    newTab: "new tab",
  },
  sectionLabels: {
    methode: "method",
    programmes: "services",
    resultats: "reviews",
    aPropos: "about",
    questions: "questions",
    nextStep: "next step",
  },
  hero: {
    kicker: "Umut Paçal · FR / TR / EN",
    subtitle: "Strength coach, at the gym and online.",
    words: ["Measure.", "Adjust.", "Progress."],
    lead: {
      before: "I coach you at the gym (",
      after:
        ") and online, at your own pace. We take stock together, I write a programme that suits you, and we move forward week after week.",
    },
    seePrograms: "see the services",
    caption: "fig. 01 — umut. · outside the gym",
    facts: [
      { value: "12", unit: "wks", label: "a programme made just for you" },
      { value: "1", unit: "/ month", label: "session together at the gym" },
      { value: "24", unit: "h", label: "to get back to you" },
      { value: "3", unit: "languages", label: "français · english · türkçe" },
    ],
    role: "Certified Personal Trainer",
  },
  method: {
    title: "Moving forward together, step by step.",
    steps: [
      {
        title: "Measure",
        text: "We start by getting to know each other: your goals, your background, a few measurements, and a starting photo only if you feel like it.",
      },
      {
        title: "Adjust",
        text: "I write a programme just for you, and we adapt it every week to how you feel, your recovery and your progress.",
      },
      {
        title: "Progress",
        text: "We keep track of your sessions to see how far you've come, and decide together what comes next. Every bit of progress counts.",
      },
    ],
    more: "see how I coach",
  },
  programs: {
    title: "Find the option that suits you.",
    lead: "Every option starts with an initial assessment.",
    empty: "Offers [À CONFIRMER]",
    all: "see the services in detail",
    forWho: "for whom",
    formatLabel: "format",
    duration: "duration",
    included: "What's included",
  },
  results: { title: "What they say.", photoOf: (name: string) => `Photo of ${name}`, before: "before", after: "after" },
  metricsLabel: "Key figures",
  about: {
    defaultTitle: "Why I became a coach",
    /** Umut's own text (D31), used while the API has none */
    defaultText: [
      "My journey in bodybuilding has taught me that building a better physique is about much more than lifting weights. It's about discipline, patience, consistency, and learning to become a better version of yourself.",
      "I became a coach because I want to help others experience that journey with the right guidance, structure, and support.",
      "I believe that every individual has different goals, needs, and limitations. That's why I focus on personalized coaching rather than one-size-fits-all solutions.",
      "My goal isn't simply to help people change their bodies. It's to help them build sustainable habits, develop confidence, understand their training, and achieve progress they can maintain for life.",
      "No shortcuts. No unrealistic promises. Just a clear purpose, consistent effort, and long-term progress.",
      "Build with Purpose.",
    ].join("\n\n"),
    specialties: "Specialties",
    more: "learn more",
    caption: "fig. 02 — portrait",
    photoAlt: "Umut at the gym",
  },
  faq: { title: "Your questions, my answers." },
  cta: { title: "Ready to start? Let's talk about your goals over a first session.", ask: "ask me a question" },
  card: { seeDetail: "see the details", seeDetailOf: (title: string) => `See the details: ${title}` },
  status: { new: "New", available: "Spots available", few: "Last spots", full: "Full" },
  recommended: "Recommended",
  formats: { salle: "at the gym", "en-ligne": "online", hybride: "gym + online" },
  price: { from: "from", vat: "VAT", unknown: "[À CONFIRMER]" },
  heroPhotoAlt: "Umut, strength coach",
};

const tr: Dict = {
  skipLink: "İçeriğe geç",
  homeLabel: "umut. — ana sayfa",
  nav: { methode: "Yöntem", programmes: "Hizmetler", avis: "Yorumlar", aPropos: "Hakkımda" },
  mainNavLabel: "Ana menü",
  booking: "Randevu isteyin",
  bookingShort: "Randevu",
  whatsappText: "Merhaba Umut, sitenizden geliyorum ve koçluk hakkında daha fazla bilgi almak istiyorum.",
  direct: { label: "doğrudan iletişim", whatsapp: "WhatsApp", phone: "Telefon", email: "E-posta", write: "WhatsApp'tan yazın" },
  menu: { open: "Menüyü aç", close: "Menüyü kapat", label: "Menü" },
  language: { label: "Dil", choose: "Dil seçin" },
  footer: {
    label: "Alt bilgi",
    contact: "İletişim",
    pages: "Sayfalar",
    socials: "Sosyal medya",
    legal: "Yasal bilgiler",
    privacy: "Gizlilik",
    madeBy: "Web sitesini geliştiren:",
    newTab: "yeni sekme",
  },
  sectionLabels: {
    methode: "yöntem",
    programmes: "hizmetler",
    resultats: "yorumlar",
    aPropos: "hakkımda",
    questions: "sorular",
    nextStep: "sonraki adım",
  },
  hero: {
    kicker: "Umut Paçal · FR / TR / EN",
    subtitle: "Fitness koçu, salonda ve online.",
    words: ["Ölç.", "Ayarla.", "İlerle."],
    lead: {
      before: "Salonda (",
      after:
        ") ve online fitness koçluğu. Başlangıç değerlendirmesi, her hafta güncellenen bir plan, kilosu kilosuna takip edilen bir ilerleme.",
    },
    seePrograms: "hizmetleri gör",
    caption: "fig. 01 — umut. · salon dışında",
    facts: [
      { value: "12", unit: "hafta", label: "sadece size özel bir program" },
      { value: "1", unit: "/ ay", label: "salonda birlikte seans" },
      { value: "24", unit: "sa", label: "size dönmek için" },
      { value: "3", unit: "dil", label: "français · english · türkçe" },
    ],
    role: "Sertifikalı Personal Trainer",
  },
  method: {
    title: "Adım adım, birlikte ilerliyoruz.",
    steps: [
      {
        title: "Ölç",
        text: "Önce tanışıyoruz: hedefleriniz, geçmişiniz, birkaç ölçü ve sadece isterseniz bir başlangıç fotoğrafı.",
      },
      {
        title: "Ayarla",
        text: "Size özel bir program hazırlıyorum ve onu her hafta hislerinize, toparlanmanıza ve ilerlemenize göre uyarlıyoruz.",
      },
      {
        title: "İlerle",
        text: "Kat ettiğiniz yolu görmek için seanslarınızı kaydediyoruz ve devamına birlikte karar veriyoruz. Her ilerleme önemli.",
      },
    ],
    more: "nasıl çalıştığımı gör",
  },
  programs: {
    title: "Size uyan formülü bulun.",
    lead: "Her teklif bir başlangıç değerlendirmesiyle başlar.",
    empty: "Teklifler [À CONFIRMER]",
    all: "hizmetlerin detayını gör",
    forWho: "kimin için",
    formatLabel: "biçim",
    duration: "süre",
    included: "Neler dahil",
  },
  results: { title: "Onlar ne diyor?", photoOf: (name: string) => `${name} fotoğrafı`, before: "önce", after: "sonra" },
  metricsLabel: "Temel rakamlar",
  about: {
    defaultTitle: "Neden koç oldum?",
    /** Umut's own text (D31), used while the API has none */
    defaultText: [
      "Vücut geliştirmedeki yolculuğum bana daha iyi bir fiziğe sahip olmanın ağırlık kaldırmaktan çok daha fazlası olduğunu öğretti. Bu aynı zamanda disiplin, sabır, düzenlilik ve kendinin daha iyi bir versiyonu olma isteğiyle ilgili.",
      "Koç oldum çünkü başkalarına bu yolculukta ihtiyaç duydukları rehberliği, yapıyı ve desteği sunarak eşlik etmek istiyorum.",
      "Her insanın kendi hedefleri, ihtiyaçları ve sınırları olduğuna inanıyorum. Bu yüzden herkese uyan hazır çözümler yerine kişiye özel bir koçluğu tercih ediyorum.",
      "Amacım yalnızca insanların vücutlarını dönüştürmelerine yardım etmek değil; aynı zamanda kalıcı alışkanlıklar edinmelerine, özgüven kazanmalarına, antrenmanlarını anlamalarına ve uzun vadeli sonuçlar elde etmelerine yardımcı olmak.",
      "Kestirme yol yok. Gerçekçi olmayan vaatler yok. Sadece net bir hedef, düzenlilik ve kalıcı ilerleme.",
      "Build with Purpose.",
    ].join("\n\n"),
    specialties: "Uzmanlık alanları",
    more: "daha fazla bilgi",
    caption: "fig. 02 — portre",
    photoAlt: "Umut salonda",
  },
  faq: { title: "Sorularınız, cevaplarım." },
  cta: { title: "Başlamaya hazır mısınız? İlk seansta hedeflerinizi konuşalım.", ask: "bana soru sorun" },
  card: { seeDetail: "detayları gör", seeDetailOf: (title: string) => `Detayları gör: ${title}` },
  status: { new: "Yeni", available: "Yer var", few: "Son yerler", full: "Dolu" },
  recommended: "Önerilen",
  formats: { salle: "salonda", "en-ligne": "online", hybride: "salon + online" },
  price: { from: "başlangıç", vat: "KDV", unknown: "[À CONFIRMER]" },
  heroPhotoAlt: "Umut, fitness koçu",
};

export const ui: Record<Lang, Dict> = { fr, en, tr };
