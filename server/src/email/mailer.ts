import { Resend } from "resend";

export interface Email {
  to: string | string[];
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer }[];
}

export interface Mailer {
  /** True when emails really leave the server (Resend is configured). */
  readonly delivers: boolean;
  send: (email: Email) => Promise<void>;
}

/**
 * Sends through Resend (same as JSXpress, D45). Without RESEND_API_KEY (development), emails are printed in the
 * API's logs instead, so every flow works before any account exists.
 */
export const createMailer = ({ apiKey, from }: { apiKey?: string; from: string }): Mailer => {
  if (!apiKey) {
    return {
      delivers: false,
      send: async ({ to, subject, text, replyTo, attachments }) => {
        const attached = attachments?.length ? `\nAttachments: ${attachments.map((a) => a.filename).join(", ")}` : "";
        console.log(
          `\n--- Email not sent (RESEND_API_KEY is unset) ---\nTo: ${to}\nReply-To: ${replyTo ?? "-"}\nSubject: ${subject}\n\n${text}${attached}\n---\n`,
        );
      },
    };
  }

  const resend = new Resend(apiKey);
  return {
    delivers: true,
    send: async ({ to, subject, text, html, replyTo, attachments }) => {
      const { error } = await resend.emails.send({ from, to, subject, text, html, replyTo, attachments });
      if (error) throw new Error(`Resend refused the email: ${error.message}`);
    },
  };
};

const optional = (value: string | undefined) => value?.trim() || undefined;

/** Every email setting, read from the environment (see .env.example). */
export const emailConfig = () => ({
  /** Public URL of the site, for the links in emails (password reset) */
  siteUrl: (optional(process.env.SITE_URL) ?? "http://localhost:4321").replace(/\/+$/, ""),
  /** Receives the contact form's messages. Unset: the email of /admin › Infos du site */
  contactEmail: optional(process.env.CONTACT_EMAIL),
  /** Also email each backup there: a copy that survives the server */
  backupEmail: optional(process.env.BACKUP_EMAIL),
});

/** The API's one mailer. MAIL_FROM must be on a domain verified in Resend. */
export const mailer = createMailer({
  apiKey: optional(process.env.RESEND_API_KEY),
  from: optional(process.env.MAIL_FROM) ?? "umut. <onboarding@resend.dev>",
});

const htmlEscapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escapes text that a visitor typed before it goes into an email's HTML. */
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => htmlEscapes[char] as string);

/** One email layout: plain, readable in any client, no images. `paragraphs` are already escaped HTML. */
export const layout = (paragraphs: string[], footer: string) =>
  `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 15px; line-height: 1.5; color: #111; max-width: 560px">
${paragraphs.map((p) => `<p style="margin: 0 0 14px">${p}</p>`).join("\n")}
<p style="margin: 24px 0 0; font-size: 13px; color: #5e5e5e">${footer}</p>
</div>`;
