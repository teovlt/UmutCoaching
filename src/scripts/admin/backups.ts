// /admin/sauvegardes, dev accounts only.
import { adminIconSvg } from "@/components/admin/icons";
import { isDev } from "@/lib/admin/roles";
import { ApiError, api, currentUser, errorText, getToken, requireLogin } from "./api";
import { clearError, showError, toast } from "./feedback";

export const startBackups = () => {
  requireLogin();

  type Mode = "off" | "server" | "email";
  type LogEntry = {
    id: string;
    ok: boolean;
    trigger: "scheduled" | "manual" | "download";
    name: string;
    documentCount: number;
    sizeBytes: number;
    emailedTo: string[];
    by: string;
    error: string;
    createdAt: string;
    available?: boolean;
  };
  type Overview = {
    enabled: boolean;
    schedule: { cron: string; timezone: string } | null;
    retention: number;
    mailerReady: boolean;
    settings: { mode: Mode; recipients: string[] };
    history: LogEntry[];
  };

  const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector) as T;
  const form = $<HTMLFormElement>("[data-settings]");
  const formError = form.querySelector<HTMLElement>("[data-error]") as HTMLElement;
  const recipientsInput = $<HTMLInputElement>("#backup-recipients");
  const runButton = $<HTMLButtonElement>("[data-run]");
  const downloadButton = $<HTMLButtonElement>("[data-download]");
  const tbody = $<HTMLTableSectionElement>("[data-history]");
  const status = $<HTMLElement>("[data-status]");
  let overview: Overview | undefined;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const size = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;

  /** "0 3 * * *" in Europe/Paris → « Tous les jours à 03:00 (heure de Paris) »; anything else as written */
  const scheduleText = (schedule: Overview["schedule"]) => {
    if (!schedule) return "Pas de sauvegarde automatique (BACKUP_CRON=off)";
    const daily = /^(\d{1,2}) (\d{1,2}) \* \* \*$/.exec(schedule.cron);
    const zone = schedule.timezone === "Europe/Paris" ? "heure de Paris" : schedule.timezone;
    if (!daily) return `« ${schedule.cron} » (${zone})`;
    return `Tous les jours à ${daily[2]?.padStart(2, "0")}:${daily[1]?.padStart(2, "0")} (${zone})`;
  };

  const selectedMode = () => (form.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value ?? "server") as Mode;

  const showRecipientsField = () => {
    const email = selectedMode() === "email";
    $("[data-recipients-field]").hidden = !email;
    $("[data-mailer-warning]").hidden = !email || Boolean(overview?.mailerReady);
  };
  form.addEventListener("change", showRecipientsField);

  const renderConfig = (data: Overview) => {
    $("[data-disabled]").hidden = data.enabled;
    runButton.disabled = !data.enabled;
    downloadButton.disabled = !data.enabled;
    const active = data.enabled && data.settings.mode !== "off" && Boolean(data.schedule);
    const state = $("[data-state]");
    state.textContent = active ? "Active" : "Désactivée";
    state.className = `admin-chip ${active ? "admin-chip--online" : "admin-chip--hidden"}`;
    for (const radio of form.querySelectorAll<HTMLInputElement>('input[name="mode"]')) {
      radio.checked = radio.value === data.settings.mode;
    }
    recipientsInput.value = data.settings.recipients.join(", ");
    $("[data-schedule]").textContent = data.settings.mode === "off" ? "Aucune (désactivée)" : scheduleText(data.schedule);
    $("[data-recipients]").textContent =
      data.settings.mode === "email" && data.settings.recipients.length ? data.settings.recipients.join(", ") : "—";
    $("[data-retention]").textContent = `Les ${data.retention} dernières sur le serveur`;
    showRecipientsField();
  };

  const typeText = (entry: LogEntry) => {
    const kind = { scheduled: "Automatique", manual: "Manuelle", download: "Téléchargement" }[entry.trigger];
    return entry.ok ? `${kind} · ${entry.emailedTo.length ? "E-mail" : "Serveur"}` : kind;
  };

  const renderHistory = (history: LogEntry[]) => {
    tbody.replaceChildren();
    if (history.length === 0) {
      const row = el("tr");
      const cell = el("td", "admin-table__empty", "Aucune sauvegarde pour l’instant.");
      cell.colSpan = 7;
      row.append(cell);
      tbody.append(row);
    }
    for (const entry of history) {
      const row = el("tr");
      const date = new Date(entry.createdAt).toLocaleString("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      const result = el("td");
      result.append(el("span", `admin-chip ${entry.ok ? "admin-chip--online" : "admin-chip--danger"}`, entry.ok ? "Réussie" : "Échouée"));
      const detail = el("td", "admin-table__detail");
      const parts = [entry.by && `Lancée par ${entry.by}`, entry.emailedTo.length ? `Envoyée à ${entry.emailedTo.join(", ")}` : ""].filter(
        Boolean,
      );
      if (parts.length) detail.append(el("span", "", parts.join(" · ")));
      if (entry.error) detail.append(el("span", "admin-table__error", entry.error));

      const action = el("td", "admin-table__action");
      if (entry.available) {
        const button = el("button", "admin-icon-btn");
        button.type = "button";
        button.innerHTML = adminIconSvg("download");
        button.setAttribute("aria-label", `Télécharger la sauvegarde du ${date}`);
        button.addEventListener("click", () => download(entry.name, button));
        action.append(button);
      }

      row.append(
        el("td", "admin-table__date", date),
        result,
        el("td", "admin-table__type", typeText(entry)),
        el("td", "admin-table__num", entry.ok ? String(entry.documentCount) : "—"),
        el("td", "admin-table__num", entry.ok ? size(entry.sizeBytes) : "—"),
        detail,
        action,
      );
      tbody.append(row);
    }
    status.textContent = `${history.length} dernière${history.length > 1 ? "s" : ""} tentative${history.length > 1 ? "s" : ""}.`;
  };

  /** The API needs the Bearer token, so a plain link can't download: fetch, then save the blob */
  const download = async (name: string, button: HTMLButtonElement) => {
    button.disabled = true;
    try {
      const res = await fetch(`/api/backups/${encodeURIComponent(name)}`, {
        headers: { Authorization: `Bearer ${getToken() ?? ""}` },
      });
      if (!res.ok) throw new ApiError(res.status, `Erreur ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast("error", `Oups, le téléchargement n’a pas marché : ${errorText(err)}`);
    } finally {
      button.disabled = false;
    }
  };

  const load = async () => {
    try {
      overview = await api<Overview>("/backups");
      renderConfig(overview);
      renderHistory(overview.history);
    } catch (err) {
      status.textContent = "";
      toast("error", `Oups, les sauvegardes n’ont pas pu être chargées : ${errorText(err)}`);
    }
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError(formError);
    const recipients = recipientsInput.value
      .split(/[,;\s]+/)
      .map((email) => email.trim())
      .filter(Boolean);
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      await api("/backups/settings", { method: "PUT", json: { mode: selectedMode(), recipients } });
      toast("success", "Configuration enregistrée ✓");
      await load();
    } catch (err) {
      showError(formError, errorText(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  const runBackup = async (button: HTMLButtonElement, asDownload: boolean) => {
    button.disabled = true;
    try {
      const made = await api<LogEntry>("/backups", { method: "POST", json: asDownload ? { download: true } : {} });
      if (asDownload) await download(made.name, button);
      else if (made.error) toast("info", `Sauvegarde faite, mais ${made.error.charAt(0).toLowerCase()}${made.error.slice(1)}`);
      else toast("success", `Sauvegarde faite ✓ ${made.documentCount} documents, ${size(made.sizeBytes)}.`);
    } catch (err) {
      toast("error", `Oups, la sauvegarde n’a pas marché : ${errorText(err)}`);
    } finally {
      await load();
      button.disabled = !overview?.enabled;
    }
  };
  runButton.addEventListener("click", () => runBackup(runButton, false));
  downloadButton.addEventListener("click", () => runBackup(downloadButton, true));

  currentUser()
    .then((user) => {
      if (!isDev(user.role)) {
        $("[data-denied]").hidden = false;
        return;
      }
      $("[data-screen]").hidden = false;
      void load();
    })
    .catch((err) => toast("error", `Oups : ${errorText(err)}`));
};
