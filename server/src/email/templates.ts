import { escapeHtml, layout } from "./mailer.js";

// The emails the API sends, in French: they go to Umut (or to the developer for the backups).

export interface ContactFields {
  name: string;
  email: string;
  phone: string;
  goal: string;
  message: string;
}

export const contactEmail = ({ name, email, phone, goal, message }: ContactFields, adminUrl: string) => {
  const lines = [`De : ${name} <${email}>`, phone && `Téléphone : ${phone}`, goal && `Objectif : ${goal}`].filter(Boolean);
  return {
    subject: `[umut.] Nouvelle demande de ${name}`,
    text: `${lines.join("\n")}\n\n${message}\n\nRépondez à cet e-mail pour lui répondre. Le message est aussi dans votre espace : ${adminUrl}`,
    html: layout(
      [
        lines.map((line) => escapeHtml(line)).join("<br>"),
        `<span style="white-space: pre-wrap">${escapeHtml(message)}</span>`,
        `<a href="${escapeHtml(adminUrl)}">Voir dans mon espace</a>`,
      ],
      "Répondez à cet e-mail pour lui répondre directement.",
    ),
  };
};

export const RESET_LINK_MINUTES = 60;

export const resetPasswordEmail = (username: string, url: string) => ({
  subject: "[umut.] Choisir un nouveau mot de passe",
  text: `Bonjour ${username},\n\nQuelqu’un a demandé un nouveau mot de passe pour votre espace umut.\nChoisissez-le ici (le lien marche ${RESET_LINK_MINUTES} minutes, une seule fois) :\n${url}\n\nSi ce n’est pas vous, ignorez cet e-mail : votre mot de passe ne change pas.`,
  html: layout(
    [
      `Bonjour ${escapeHtml(username)},`,
      "Quelqu’un a demandé un nouveau mot de passe pour votre espace umut.",
      `<a href="${escapeHtml(url)}" style="display: inline-block; padding: 12px 20px; background: #1f4fd8; color: #fff; text-decoration: none; font-weight: bold">Choisir un nouveau mot de passe</a>`,
      `Le lien marche ${RESET_LINK_MINUTES} minutes, une seule fois.`,
    ],
    "Si ce n’est pas vous, ignorez cet e-mail : votre mot de passe ne change pas.",
  ),
});

export const backupEmail = (name: string, documentCount: number, size: string) => {
  const text = `Sauvegarde chiffrée de la base umut. (${documentCount} documents, ${size}). Seule BACKUP_ENCRYPTION_KEY peut l’ouvrir : voir « Sauvegardes » dans le README.`;
  return { subject: `[umut.] Sauvegarde ${name}`, text, html: layout([escapeHtml(text)], "Envoyé automatiquement par l’API.") };
};
