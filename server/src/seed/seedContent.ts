import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Faq } from "../models/Faq.js";
import { Programme } from "../models/Programme.js";
import { getSettings } from "../models/Settings.js";

// Starting content, written to look finished so the site can go online:
// Umut reviews and corrects it in /admin. Facts he confirmed (23/11/2026 and
// 16/12/2026, docs/05-decisions.md D31) are used as is; the wording of the
// offers is a first draft for him to check.
// Never invented, because they would mislead visitors or break the law: no
// testimonials (need a client's written consent), no result figures, no
// prices (he does not want them shown), no professional card, SIRET or
// insurance (not yet: Swiss business to be created).
//
// Safe to run again: existing programmes (by slug), FAQ entries (by question)
// and settings fields already filled are left untouched, so edits made in
// /admin are never overwritten. With --overwrite, the seeded programmes, FAQ
// entries and settings fields are reset to the values below (other content
// is kept).
// In production, from the api container: node dist/seed/seedContent.js

const overwrite = process.argv.includes("--overwrite");

// The three services Umut confirmed on 16/12/2026 (D31), without prices.
// Nutrition and pre / postnatal are not offered (not to be mentioned).
const programmes = [
  {
    slug: "coaching-individuel",
    title: "Coaching one to one",
    summary: "Séances individuelles : technique, charges et progression suivies de près.",
    audience: "Perte ou prise de poids, prise de muscle, gain de force, posture. Débutants comme sportifs confirmés.",
    format: "salle",
    duration: "45–75 min",
    includes: [
      "Première séance : bilan complet, mensurations et objectifs",
      "Programme écrit pour vous, ajusté chaque semaine",
      "Correction de la technique sur chaque exercice",
      "Suivi des charges et des mensurations séance après séance",
      "Questions entre les séances sur WhatsApp, réponse sous 24 h",
    ],
    steps: [
      { label: "Bilan", text: "Mensurations, historique, objectifs et photo de départ si vous le souhaitez." },
      { label: "Plan", text: "Un programme adapté à votre niveau, à votre emploi du temps et à votre objectif." },
      { label: "Séances", text: "1 à 2 séances par semaine ensemble : technique, charges, intensité." },
      { label: "Ajustements", text: "Le programme évolue chaque semaine selon vos chiffres et votre récupération." },
    ],
    compare: ["bilan", "programme", "messages", "seance", "technique"],
    featured: true,
    order: 0,
  },
  // Services 2 and 3: Umut's offer sheet "Build with Purpose" (16/12/2026),
  // without its prices
  {
    slug: "programme-musculation",
    title: "Programme de musculation",
    summary: "Un programme personnalisé sur 12 semaines, avec planification du cardio, pour vous entraîner en autonomie.",
    audience: "Sportifs autonomes qui souhaitent une structure claire et adaptée à leurs objectifs. Sans suivi régulier : pas de check-in hebdomadaire, de messagerie continue ni de séance en présentiel.",
    format: "en-ligne",
    duration: "12 semaines",
    includes: [
      "Questionnaire de départ : objectifs, expérience, disponibilités, matériel et éventuelles limitations",
      "Programme de musculation personnalisé et répartition des séances dans la semaine",
      "Exercices, séries, répétitions, temps de repos et repères d'intensité (RIR / RPE)",
      "Progression structurée sur 12 semaines, avec consignes d'exécution",
      "Planification du cardio adaptée à vos objectifs et à vos capacités",
      "Guide général d'information sur les compléments alimentaires",
      "Programme remis au format numérique",
    ],
    steps: [
      { label: "Démarrage", text: "Questionnaire de départ : objectifs, expérience, disponibilités, matériel." },
      { label: "Programme", text: "Vous recevez votre programme personnalisé au format numérique, avec les consignes d'exécution." },
      { label: "12 semaines", text: "Vous suivez la progression prévue, semaine après semaine, en autonomie." },
    ],
    compare: ["bilan", "programme", "cardio"],
    order: 1,
  },
  {
    slug: "coaching-complet",
    title: "Coaching complet",
    summary: "Un accompagnement personnalisé sur 12 semaines : programme, suivi chaque semaine et une séance en présentiel par mois.",
    audience: "Vous voulez progresser avec une programmation, un suivi et des échanges réguliers, débutant comme confirmé.",
    format: "hybride",
    duration: "12 semaines",
    includes: [
      "Programme de musculation personnalisé, adapté à vos objectifs et à votre niveau",
      "Planification du cardio individualisée",
      "Guide général d'information sur les compléments alimentaires",
      "Check-in chaque semaine : poids, ressenti, régularité et progression",
      "Suivi des photos et des mensurations, si vous souhaitez les partager",
      "Programme ajusté quand vos données de suivi le justifient",
      "Échanges par message pendant tout le coaching, réponse sous 24 h",
      "Une séance individuelle en présentiel par mois (3 sur 12 semaines), avec analyse de la technique",
    ],
    steps: [
      { label: "Semaine 0", text: "Démarrage : questionnaire, objectifs, historique d'entraînement, photos et mesures facultatives, mise en place du programme." },
      { label: "Chaque semaine", text: "Check-in : performances, récupération, régularité et difficultés rencontrées." },
      { label: "Chaque mois", text: "Séance en présentiel : revue des mouvements et bilan intermédiaire." },
      { label: "Semaine 12", text: "Bilan final et discussion des prochaines étapes." },
    ],
    compare: ["bilan", "programme", "cardio", "checkin", "messages", "seance", "technique"],
    order: 2,
  },
];

// Offers seeded before 16/12/2026 that are no longer offered: hidden, and
// deleted with --overwrite
const retiredSlugs = ["coaching-en-ligne", "nutrition", "pre-post-natal"];

const faqs = [
  {
    question: "Je débute complètement, c'est pour moi ?",
    answer:
      "Oui. La première séance sert justement à partir de votre niveau réel : on apprend les mouvements de base avant d'ajouter de la charge.",
  },
  {
    question: "Combien de séances par semaine ?",
    answer: "En général 1 à 2 séances avec moi, complétées si besoin par des séances en autonomie prévues dans votre programme.",
  },
  {
    question: "Comment se passe la première séance ?",
    answer:
      "Mensurations détaillées, échange sur vos objectifs et votre historique, photo de départ si vous le souhaitez, puis une première prise en main en salle.",
  },
  {
    question: "Programme de musculation ou coaching complet ?",
    answer:
      "Le programme de musculation vous donne un plan personnalisé sur 12 semaines, que vous suivez en autonomie. Le coaching complet ajoute le suivi : check-in chaque semaine, programme ajusté selon vos données, échanges par message et une séance en présentiel par mois.",
  },
  {
    question: "Comment se passe le coaching complet ?",
    answer:
      "Votre programme est dans un Google Sheets, on échange sur WhatsApp, vous faites votre bilan chaque dimanche et je réponds sous 24 h.",
  },
  {
    question: "En combien de temps verrai-je des résultats ?",
    answer:
      "Cela dépend de votre point de départ, de votre régularité et de votre récupération. C'est pour ça que tout est mesuré : on voit chaque semaine ce qui bouge et on ajuste.",
  },
  {
    question: "Puis-je annuler une séance ?",
    answer: "Oui, gratuitement jusqu'à 24 h avant. Au-delà, la séance est due.",
  },
  {
    question: "Comment payer ?",
    answer: "En espèces ou par virement.",
  },
  {
    question: "Dans quelle langue se passe le coaching ?",
    answer: "En français, en turc ou en anglais, au choix.",
  },
];

// D18: no "years of experience", he is a new coach
// FAQ entries seeded before 16/12/2026 that no longer apply (gym membership is
// not to be mentioned; "coaching en ligne" is now "coaching complet")
const retiredQuestions = ["Faut-il un abonnement à une salle ?", "Comment se passe le coaching en ligne ?"];

// Facts from his offers (D31), no result figure
const metrics = [
  { value: "12", unit: "sem.", label: "programme personnalisé" },
  { value: "1", unit: "/ mois", label: "séance en présentiel" },
  { value: "24", unit: "h", label: "délai de réponse" },
  { value: "3", unit: "langues", label: "français · english · türkçe" },
];

// Contact details confirmed by Umut on 23/11/2026; area confirmed on
// 16/12/2026. The gym is not to be named (D31).
const siteSettings = {
  city: "Bellegarde-sur-Valserine · Pays de Gex · Genève",
  country: "France",
  phone: "06 31 76 49 99",
  email: "umut.coachsportif@gmail.com",
  hours: "lun–ven 09:00–18:00 · sam 09:00–15:00",
};

const socials = [
  { label: "Instagram", url: "https://www.instagram.com/umut.coachsportif" },
  { label: "TikTok", url: "https://www.tiktok.com/@umut.coachsportif" },
];

// His own text, sent on 16/12/2026 in French and English (D31)
const about = {
  title: "Pourquoi suis-je devenu coach\u202f?",
  text: [
    "Mon parcours dans le bodybuilding m'a appris que construire un meilleur physique ne se résume pas à soulever des poids. C'est aussi une question de discipline, de patience, de régularité et de volonté de devenir une meilleure version de soi-même.",
    "Je suis devenu coach parce que je souhaite accompagner les autres dans ce parcours, en leur apportant les conseils, la structure et le soutien dont ils ont besoin.",
    "Je crois que chaque personne est différente, avec ses propres objectifs, besoins et limites. C'est pourquoi je privilégie un accompagnement personnalisé plutôt que des solutions toutes faites.",
    "Mon objectif n'est pas simplement d'aider les personnes à transformer leur physique, mais aussi à développer des habitudes durables, gagner en confiance, comprendre leur entraînement et obtenir des résultats sur le long terme.",
    "Pas de raccourcis. Pas de promesses irréalistes. Juste un objectif clair, de la régularité et des progrès durables.",
    "Build with Purpose.",
  ].join("\n\n"),
  tags: ["force", "prise-de-masse", "sèche"],
};

// Confirmed on 16/12/2026. No professional card, SIRET or insurance yet (his
// Swiss business is to be created): left empty, those lines are not shown.
const qualification = "Personal Trainer certifié EREPS niveau 4 · Coach plateau & small group";

// Confirmed on 23/11/2026; VAT depends on his legal status (Q16), shown on the
// site as [À CONFIRMER] until set in /admin › Mentions légales
const pricingTerms = [
  "Bilan de départ inclus dans les offres",
  "Annulation gratuite jusqu'à 24 h avant, sinon la séance est due",
  "Paiement en espèces ou par virement",
];

// Seeded before 28/12/2026, no longer true for the 12-week offers (D52):
// removed from the settings even if already seeded
const retiredTerms = ["Sans engagement de durée", "No minimum commitment", "Süre taahhüdü yok"];

// English and Turkish versions of the content above (docs/05-decisions.md
// D25), stored under `i18n` and editable in /admin. Same facts, translated.
const programmeTranslations: Record<string, { en: object; tr: object }> = {
  "coaching-individuel": {
    en: {
      title: "One-to-one coaching",
      summary: "One-to-one sessions: technique, loads and progress closely tracked.",
      audience: "Weight loss or gain, muscle gain, strength gain, posture. Beginners and experienced lifters alike.",
      duration: "45–75 min",
      includes: [
        "First session: full assessment, measurements and goals",
        "A programme written for you, adjusted every week",
        "Technique corrected on every exercise",
        "Loads and measurements tracked session after session",
        "Questions between sessions on WhatsApp, reply within 24 h",
      ],
      steps: [
        { label: "Assessment", text: "Measurements, history, goals and a starting photo if you wish." },
        { label: "Plan", text: "A programme suited to your level, your schedule and your goal." },
        { label: "Sessions", text: "1 to 2 sessions a week together: technique, loads, intensity." },
        { label: "Adjustments", text: "The programme changes every week based on your numbers and your recovery." },
      ],
    },
    tr: {
      title: "Birebir koçluk",
      summary: "Birebir seanslar: teknik, ağırlıklar ve ilerleme yakından takip edilir.",
      audience: "Kilo verme veya alma, kas kazanımı, kuvvet artışı, duruş. Yeni başlayanlar da deneyimli sporcular da.",
      duration: "45–75 dk",
      includes: [
        "İlk seans: kapsamlı değerlendirme, ölçüler ve hedefler",
        "Size özel yazılan, her hafta güncellenen bir program",
        "Her egzersizde teknik düzeltme",
        "Ağırlıklar ve ölçüler seanstan seansa takip edilir",
        "Seanslar arasında WhatsApp'tan sorular, 24 saat içinde yanıt",
      ],
      steps: [
        { label: "Değerlendirme", text: "Ölçüler, geçmiş, hedefler ve isterseniz bir başlangıç fotoğrafı." },
        { label: "Plan", text: "Seviyenize, programınıza ve hedefinize uygun bir program." },
        { label: "Seanslar", text: "Haftada 1-2 ortak seans: teknik, ağırlık, yoğunluk." },
        { label: "Ayarlamalar", text: "Program, rakamlarınıza ve toparlanmanıza göre her hafta güncellenir." },
      ],
    },
  },
  "programme-musculation": {
    en: {
      title: "Strength training programme",
      summary: "A personalised 12-week programme, with cardio planning, to train on your own.",
      audience: "Self-reliant athletes who want a clear structure suited to their goals. No regular follow-up: no weekly check-in, ongoing messaging or in-person session.",
      duration: "12 weeks",
      includes: [
        "Starting questionnaire: goals, experience, availability, equipment and any limitations",
        "A personalised strength programme and your weekly session split",
        "Exercises, sets, reps, rest times and intensity cues (RIR / RPE)",
        "Structured progression over 12 weeks, with execution cues",
        "Cardio planning suited to your goals and abilities",
        "General information guide on supplements",
        "Programme delivered in digital format",
      ],
      steps: [
        { label: "Start", text: "Starting questionnaire: goals, experience, availability, equipment." },
        { label: "Programme", text: "You receive your personalised programme in digital format, with execution cues." },
        { label: "12 weeks", text: "You follow the planned progression, week after week, on your own." },
      ],
    },
    tr: {
      title: "Ağırlık antrenmanı programı",
      summary: "Kendi başınıza antrenman yapmanız için, kardiyo planlamalı, 12 haftalık kişiye özel program.",
      audience: "Hedeflerine uygun net bir yapı isteyen, kendi başına çalışabilen sporcular. Düzenli takip yok: haftalık değerlendirme, sürekli mesajlaşma veya yüz yüze seans içermez.",
      duration: "12 hafta",
      includes: [
        "Başlangıç anketi: hedefler, deneyim, uygunluk, ekipman ve olası kısıtlamalar",
        "Kişiye özel ağırlık programı ve seansların haftalık dağılımı",
        "Egzersizler, setler, tekrarlar, dinlenme süreleri ve yoğunluk göstergeleri (RIR / RPE)",
        "Uygulama talimatlarıyla 12 haftalık yapılandırılmış ilerleme",
        "Hedeflerinize ve kapasitenize uygun kardiyo planlaması",
        "Takviyeler hakkında genel bilgilendirme rehberi",
        "Dijital formatta teslim edilen program",
      ],
      steps: [
        { label: "Başlangıç", text: "Başlangıç anketi: hedefler, deneyim, uygunluk, ekipman." },
        { label: "Program", text: "Uygulama talimatlarıyla birlikte kişiye özel programınızı dijital formatta alırsınız." },
        { label: "12 hafta", text: "Planlanan ilerlemeyi hafta hafta, kendi başınıza uygularsınız." },
      ],
    },
  },
  "coaching-complet": {
    en: {
      title: "Full coaching",
      summary: "Personalised 12-week coaching: programme, weekly follow-up and one in-person session a month.",
      audience: "You want to progress with programming, follow-up and regular contact, whether beginner or experienced.",
      duration: "12 weeks",
      includes: [
        "A personalised strength programme suited to your goals and level",
        "Individual cardio planning",
        "General information guide on supplements",
        "Weekly check-in: weight, how you feel, consistency and progress",
        "Photo and measurement tracking, if you wish to share them",
        "Programme adjusted when your tracking data calls for it",
        "Messaging throughout the coaching, reply within 24 h",
        "One in-person session a month (3 over 12 weeks), with technique analysis",
      ],
      steps: [
        { label: "Week 0", text: "Start: questionnaire, goals, training history, optional photos and measurements, programme set up." },
        { label: "Every week", text: "Check-in: performance, recovery, consistency and difficulties." },
        { label: "Every month", text: "In-person session: movement review and mid-point assessment." },
        { label: "Week 12", text: "Final assessment and discussion of next steps." },
      ],
    },
    tr: {
      title: "Tam koçluk",
      summary: "12 haftalık kişiye özel koçluk: program, haftalık takip ve ayda bir yüz yüze seans.",
      audience: "Yeni başlayan veya deneyimli; programlama, takip ve düzenli iletişimle ilerlemek istiyorsunuz.",
      duration: "12 hafta",
      includes: [
        "Hedeflerinize ve seviyenize uygun kişiye özel ağırlık programı",
        "Kişiye özel kardiyo planlaması",
        "Takviyeler hakkında genel bilgilendirme rehberi",
        "Haftalık değerlendirme: kilo, hisler, düzenlilik ve ilerleme",
        "Paylaşmak isterseniz fotoğraf ve ölçü takibi",
        "Takip verileriniz gerektirdiğinde güncellenen program",
        "Koçluk boyunca mesajlaşma, 24 saat içinde yanıt",
        "Ayda bir birebir yüz yüze seans (12 haftada 3), teknik analiziyle",
      ],
      steps: [
        { label: "Hafta 0", text: "Başlangıç: anket, hedefler, antrenman geçmişi, isteğe bağlı fotoğraf ve ölçüler, programın kurulması." },
        { label: "Her hafta", text: "Değerlendirme: performans, toparlanma, düzenlilik ve yaşanan zorluklar." },
        { label: "Her ay", text: "Yüz yüze seans: hareketlerin gözden geçirilmesi ve ara değerlendirme." },
        { label: "Hafta 12", text: "Final değerlendirmesi ve sonraki adımların konuşulması." },
      ],
    },
  },
};

// Keyed by the French question
const faqTranslations: Record<string, { en: object; tr: object }> = {
  "Je débute complètement, c'est pour moi ?": {
    en: {
      question: "I'm a complete beginner, is this for me?",
      answer: "Yes. The first session is there precisely to start from your real level: we learn the basic movements before adding load.",
    },
    tr: {
      question: "Tamamen yeni başlıyorum, bu bana uygun mu?",
      answer: "Evet. İlk seans tam olarak gerçek seviyenizden başlamak içindir: ağırlık eklemeden önce temel hareketleri öğreniriz.",
    },
  },
  "Combien de séances par semaine ?": {
    en: {
      question: "How many sessions a week?",
      answer: "Usually 1 to 2 sessions with me, plus, if needed, sessions on your own planned in your programme.",
    },
    tr: {
      question: "Haftada kaç seans?",
      answer: "Genellikle benimle 1-2 seans; gerekirse programınızda planlanan bireysel seanslarla tamamlanır.",
    },
  },
  "Comment se passe la première séance ?": {
    en: {
      question: "What happens in the first session?",
      answer:
        "Detailed measurements, a talk about your goals and your history, a starting photo if you wish, then a first hands-on session at the gym.",
    },
    tr: {
      question: "İlk seans nasıl geçiyor?",
      answer:
        "Detaylı ölçüler, hedefleriniz ve geçmişiniz üzerine bir konuşma, isterseniz başlangıç fotoğrafı, ardından salonda ilk uygulama.",
    },
  },
  "Programme de musculation ou coaching complet ?": {
    en: {
      question: "Training programme or full coaching?",
      answer:
        "The training programme gives you a personalised 12-week plan that you follow on your own. Full coaching adds the follow-up: a weekly check-in, a programme adjusted to your data, messaging and one in-person session a month.",
    },
    tr: {
      question: "Antrenman programı mı, tam koçluk mu?",
      answer:
        "Antrenman programı, kendi başınıza uyguladığınız 12 haftalık kişiye özel bir plan sunar. Tam koçluk buna takibi ekler: haftalık değerlendirme, verilerinize göre güncellenen program, mesajlaşma ve ayda bir yüz yüze seans.",
    },
  },
  "Comment se passe le coaching complet ?": {
    en: {
      question: "How does full coaching work?",
      answer:
        "Over 12 weeks: a start (questionnaire, goals, programme), a check-in every week, an in-person session every month and a final assessment. We keep in touch by message and I reply within 24 h.",
    },
    tr: {
      question: "Tam koçluk nasıl işliyor?",
      answer:
        "12 hafta boyunca: bir başlangıç (anket, hedefler, program), her hafta bir değerlendirme, her ay yüz yüze bir seans ve bir final değerlendirmesi. Mesajla iletişimde kalırız, 24 saat içinde yanıt veririm.",
    },
  },
  "En combien de temps verrai-je des résultats ?": {
    en: {
      question: "How soon will I see results?",
      answer:
        "It depends on your starting point, your consistency and your recovery. That's why everything is measured: we see what moves every week and adjust.",
    },
    tr: {
      question: "Sonuçları ne zaman görürüm?",
      answer:
        "Başlangıç noktanıza, düzenliliğinize ve toparlanmanıza bağlıdır. Bu yüzden her şey ölçülür: her hafta neyin değiştiğini görür ve ayarlarız.",
    },
  },
  "Puis-je annuler une séance ?": {
    en: { question: "Can I cancel a session?", answer: "Yes, free of charge up to 24 h before. After that, the session is due." },
    tr: { question: "Bir seansı iptal edebilir miyim?", answer: "Evet, 24 saat öncesine kadar ücretsiz. Sonrasında seans ücreti alınır." },
  },
  "Comment payer ?": {
    en: { question: "How do I pay?", answer: "In cash or by bank transfer." },
    tr: { question: "Nasıl ödeme yapılır?", answer: "Nakit veya banka havalesiyle." },
  },
  "Dans quelle langue se passe le coaching ?": {
    en: { question: "In which language is the coaching?", answer: "In French, Turkish or English, as you prefer." },
    tr: { question: "Koçluk hangi dilde yapılıyor?", answer: "Fransızca, Türkçe veya İngilizce, tercihinize göre." },
  },
};

const settingsTranslations = {
  en: {
    hours: "Mon–Fri 09:00–18:00 · Sat 09:00–15:00",
    aboutTitle: "Why I became a coach",
    aboutText: [
      "My journey in bodybuilding has taught me that building a better physique is about much more than lifting weights. It's about discipline, patience, consistency, and learning to become a better version of yourself.",
      "I became a coach because I want to help others experience that journey with the right guidance, structure, and support.",
      "I believe that every individual has different goals, needs, and limitations. That's why I focus on personalized coaching rather than one-size-fits-all solutions.",
      "My goal isn't simply to help people change their bodies. It's to help them build sustainable habits, develop confidence, understand their training, and achieve progress they can maintain for life.",
      "No shortcuts. No unrealistic promises. Just a clear purpose, consistent effort, and long-term progress.",
      "Build with Purpose.",
    ].join("\n\n"),
    aboutTags: ["strength", "muscle-gain", "cutting"],
    pricingTerms: [
      "Starting assessment included in every offer",
      "Free cancellation up to 24 h before, otherwise the session is due",
      "Payment in cash or by bank transfer",
    ],
    metrics: [
      { value: "12", unit: "wks", label: "personalised programme" },
      { value: "1", unit: "/ month", label: "in-person session" },
      { value: "24", unit: "h", label: "reply time" },
      { value: "3", unit: "languages", label: "français · english · türkçe" },
    ],
  },
  tr: {
    hours: "Pzt–Cum 09:00–18:00 · Cmt 09:00–15:00",
    // Translated by the developer from his French and English text: to check with him
    aboutTitle: "Neden koç oldum?",
    aboutText: [
      "Vücut geliştirmedeki yolculuğum bana daha iyi bir fiziğe sahip olmanın ağırlık kaldırmaktan çok daha fazlası olduğunu öğretti. Bu aynı zamanda disiplin, sabır, düzenlilik ve kendinin daha iyi bir versiyonu olma isteğiyle ilgili.",
      "Koç oldum çünkü başkalarına bu yolculukta ihtiyaç duydukları rehberliği, yapıyı ve desteği sunarak eşlik etmek istiyorum.",
      "Her insanın kendi hedefleri, ihtiyaçları ve sınırları olduğuna inanıyorum. Bu yüzden herkese uyan hazır çözümler yerine kişiye özel bir koçluğu tercih ediyorum.",
      "Amacım yalnızca insanların vücutlarını dönüştürmelerine yardım etmek değil; aynı zamanda kalıcı alışkanlıklar edinmelerine, özgüven kazanmalarına, antrenmanlarını anlamalarına ve uzun vadeli sonuçlar elde etmelerine yardımcı olmak.",
      "Kestirme yol yok. Gerçekçi olmayan vaatler yok. Sadece net bir hedef, düzenlilik ve kalıcı ilerleme.",
      "Build with Purpose.",
    ].join("\n\n"),
    aboutTags: ["kuvvet", "kas-kazanımı", "definasyon"],
    pricingTerms: [
      "Başlangıç değerlendirmesi tüm tekliflere dahil",
      "24 saat öncesine kadar ücretsiz iptal, sonrasında seans ücreti alınır",
      "Nakit veya banka havalesiyle ödeme",
    ],
    metrics: [
      { value: "12", unit: "hafta", label: "kişiye özel program" },
      { value: "1", unit: "/ ay", label: "yüz yüze seans" },
      { value: "24", unit: "sa", label: "yanıt süresi" },
      { value: "3", unit: "dil", label: "français · english · türkçe" },
    ],
  },
};

/** "…moi ?" with a plain or non-breaking space: same key */
const sameText = (value: string) => value.replace(/[\u00a0\u202f]/g, " ");
const faqTranslation = (question: string) => Object.entries(faqTranslations).find(([fr]) => sameText(fr) === sameText(question))?.[1];

const run = async () => {
  await connectDB();
  if (overwrite) console.log("--overwrite: seeded content is reset");

  let created = 0;
  let translated = 0;
  let compared = 0;
  for (const programme of programmes) {
    const i18n = programmeTranslations[programme.slug];
    const doc = { ...programme, ...(i18n ? { i18n } : {}) };
    const result = overwrite
      ? await Programme.updateOne({ slug: programme.slug }, { $set: doc }, { upsert: true })
      : await Programme.updateOne({ slug: programme.slug }, { $setOnInsert: doc }, { upsert: true });
    created += result.upsertedCount;
    // A programme seeded before the translations existed gets them, unless
    // an English title was already typed in /admin
    if (!overwrite && i18n && !result.upsertedCount) {
      const filled = await Programme.updateOne({ slug: programme.slug, "i18n.en.title": { $in: ["", null] } }, { $set: { i18n } });
      translated += filled.modifiedCount;
    }
    // A programme seeded before the home comparison cards (D42) gets its rows,
    // unless some were already ticked in /admin
    if (!overwrite && !result.upsertedCount) {
      const filled = await Programme.updateOne(
        { slug: programme.slug, $or: [{ compare: { $exists: false } }, { compare: { $size: 0 } }] },
        { $set: { compare: programme.compare } },
      );
      compared += filled.modifiedCount;
    }
  }
  const retired = overwrite
    ? await Programme.deleteMany({ slug: { $in: retiredSlugs } })
    : await Programme.updateMany({ slug: { $in: retiredSlugs } }, { $set: { visible: false } });
  const retiredCount = "deletedCount" in retired ? retired.deletedCount : retired.modifiedCount;
  // The first seed's one-to-one offer, still untouched: new title, no price
  // (Umut shows no prices, D31). An offer he renamed or priced is left alone.
  const oldOneToOne = await Programme.updateOne(
    { slug: "coaching-individuel", title: "Coaching individuel", priceFrom: 80 },
    { $set: { title: "Coaching one to one" }, $unset: { priceFrom: "" } },
  );
  if (oldOneToOne.modifiedCount) console.log("Programmes: first-seed one-to-one offer renamed, price removed");
  if (retiredCount) console.log(`Programmes: ${retiredCount} retired offer(s) ${overwrite ? "deleted" : "hidden"}`);
  if (translated) console.log(`Programmes: English and Turkish added to ${translated}`);
  if (compared) console.log(`Programmes: comparison rows added to ${compared}`);
  console.log(`Programmes: ${created} created, ${programmes.length - created} ${overwrite ? "reset" : "already there"}`);

  created = 0;
  translated = 0;
  for (const [order, faq] of faqs.entries()) {
    const i18n = faqTranslation(faq.question);
    const doc = { ...faq, order, pages: ["accueil"], ...(i18n ? { i18n } : {}) };
    const result = await Faq.updateOne({ question: faq.question }, overwrite ? { $set: doc } : { $setOnInsert: doc }, { upsert: true });
    created += result.upsertedCount;
    if (!overwrite && i18n && !result.upsertedCount) {
      const filled = await Faq.updateOne({ question: faq.question, "i18n.en.question": { $in: ["", null] } }, { $set: { i18n } });
      translated += filled.modifiedCount;
    }
  }
  const oldFaqs = overwrite
    ? await Faq.deleteMany({ question: { $in: retiredQuestions } })
    : await Faq.updateMany({ question: { $in: retiredQuestions } }, { $set: { visible: false } });
  const oldCount = "deletedCount" in oldFaqs ? oldFaqs.deletedCount : oldFaqs.modifiedCount;
  if (oldCount) console.log(`FAQ: ${oldCount} outdated question(s) ${overwrite ? "deleted" : "hidden"}`);
  if (translated) console.log(`FAQ: English and Turkish added to ${translated}`);
  console.log(`FAQ: ${created} created, ${faqs.length - created} ${overwrite ? "reset" : "already there"}`);

  // Without --overwrite, only empty fields are filled: a value set in /admin
  // is never replaced
  const settings = await getSettings();
  const filled: string[] = [];
  const fill = (field: string, value: unknown, isEmpty: boolean) => {
    if (overwrite || isEmpty) {
      settings.set(field, value);
      filled.push(field);
    }
  };
  // A field still holding the first draft of an earlier seed counts as empty:
  // Umut's answers of 16/12/2026 replace it (D31), his own edits are kept
  const draft = (field: string, ...starts: string[]) => {
    const value = settings.get(field);
    return typeof value === "string" && starts.some((start) => value.startsWith(start));
  };
  for (const [field, value] of Object.entries(siteSettings)) fill(field, value, !settings.get(field) || draft(field, "Bellegarde-sur-Valserine"));
  if (draft("gym", "Profit Valserhône")) fill("gym", "", true);
  fill("metrics", metrics, settings.metrics.length < 2);
  fill(
    "socials",
    socials,
    settings.socials.every((s) => !s.url),
  );
  const oldAbout = draft("about.text", "Je m'entraîne en musculation depuis");
  fill("about.title", about.title, !settings.about?.title || oldAbout);
  fill("about.text", about.text, !settings.about?.text || oldAbout);
  fill("about.tags", about.tags, !settings.about?.tags.length);
  fill("pricingTerms", pricingTerms, !settings.pricingTerms?.length);
  fill("legal.qualification", qualification, !settings.legal?.qualification);
  fill("i18n", settingsTranslations, !settings.get("i18n.en.aboutText") || oldAbout);
  for (const field of ["pricingTerms", "i18n.en.pricingTerms", "i18n.tr.pricingTerms"]) {
    const terms = [...((settings.get(field) as string[] | undefined) ?? [])];
    const kept = terms.filter((term) => !retiredTerms.includes(term.trim()));
    if (kept.length === terms.length) continue;
    settings.set(field, kept);
    console.log(`Settings: outdated term removed from ${field}`);
  }
  await settings.save();
  console.log(filled.length ? `Settings: ${overwrite ? "set" : "filled"} ${filled.join(", ")}` : "Settings: already filled in");

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
