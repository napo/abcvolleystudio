import { ArchiveRestore, Database, Download, HardDrive, Info, ShieldCheck, Upload } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { useServices } from "../../app/services";
import type { UserContentSnapshot } from "../../domain/repositories";
import { useTranslation } from "react-i18next";

export function SettingsBackupPage() {
  const { t } = useTranslation();
  const { bundled, user } = useServices();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const { data: manifest } = useQuery({
    queryKey: ["manifest"],
    queryFn: () => bundled.getManifest(),
  });
  const { data: snapshot } = useQuery({
    queryKey: ["user-snapshot"],
    queryFn: () => user.exportSnapshot(),
  });

  async function exportBackup() {
    const current = await user.exportSnapshot();
    const archiveManifest = {
      format: "abc-volley-user-backup",
      schemaVersion: "1.0.0",
      exportedAt: current.exportedAt,
      bundledContentVersion: manifest?.contentVersion ?? null,
    };
    const archive = zipSync({
      "manifest.json": strToU8(JSON.stringify(archiveManifest, null, 2)),
      "user-content.json": strToU8(JSON.stringify(current, null, 2)),
    });
    downloadBlob(
      new Blob([archive.buffer as ArrayBuffer], { type: "application/zip" }),
      `abc-volley-backup-${new Date().toISOString().slice(0, 10)}.zip`,
    );
    setNotice(t("settings.exported"));
  }

  async function importBackup(file: File) {
    try {
      const archive = unzipSync(new Uint8Array(await file.arrayBuffer()));
      const payload = archive["user-content.json"];
      if (!payload) throw new Error(t("settings.missingPayload"));
      const parsed = JSON.parse(strFromU8(payload)) as UserContentSnapshot;
      await user.importSnapshot(parsed);
      await queryClient.invalidateQueries();
      setNotice(t("settings.imported", { cards: parsed.cards.length, sessions: parsed.sessions.length }));
    } catch (error) {
      setNotice(t("settings.importFailed", { error: error instanceof Error ? error.message : String(error) }));
    }
  }

  return (
    <main className="page settings-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("settings.system")}</p>
          <h1>{t("settings.title")}</h1>
          <p className="page-intro">{t("settings.intro")}</p>
        </div>
      </header>
      {notice && <p className="inline-notice">{notice}</p>}
      <div className="settings-grid">
        <section className="settings-card">
          <span className="settings-card__icon"><Database /></span>
          <p className="eyebrow">{t("settings.package")}</p>
          <h2>{t("settings.bundled")}</h2>
          <dl>
            <div><dt>{t("settings.contentVersion")}</dt><dd>{manifest?.contentVersion ?? "—"}</dd></div>
            <div><dt>{t("settings.schemaVersion")}</dt><dd>{manifest?.schemaVersion ?? "—"}</dd></div>
            <div><dt>{t("settings.mode")}</dt><dd>{t("settings.readOnly")}</dd></div>
          </dl>
          <p className="settings-hint"><ShieldCheck size={16} /> {t("settings.noSources")}</p>
        </section>
        <section className="settings-card">
          <span className="settings-card__icon"><HardDrive /></span>
          <p className="eyebrow">{t("settings.adapter")}</p>
          <h2>{t(`settings.adapters.${user.adapterKind}`)}</h2>
          <dl>
            <div><dt>{t("settings.userCards")}</dt><dd>{snapshot?.cards.length ?? 0}</dd></div>
            <div><dt>{t("settings.revisions")}</dt><dd>{snapshot?.revisions.length ?? 0}</dd></div>
            <div><dt>{t("settings.sessions")}</dt><dd>{snapshot?.sessions.length ?? 0}</dd></div>
          </dl>
          <p className="settings-hint">{t("settings.persistenceHint")}</p>
        </section>
        <section className="settings-card settings-card--wide">
          <span className="settings-card__icon"><ArchiveRestore /></span>
          <p className="eyebrow">{t("settings.portability")}</p>
          <h2>{t("settings.backupTitle")}</h2>
          <p>{t("settings.backupText")}</p>
          <div className="button-row">
            <button className="button button--primary" type="button" onClick={exportBackup}>
              <Download size={17} /> {t("settings.export")}
            </button>
            <button className="button" type="button" onClick={() => inputRef.current?.click()}>
              <Upload size={17} /> {t("settings.import")}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".zip,application/zip"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importBackup(file);
              }}
            />
          </div>
        </section>
        <section className="settings-card">
          <span className="settings-card__icon"><Info /></span>
          <p className="eyebrow">{t("settings.about")}</p>
          <h2>ABC Volley Studio</h2>
          <dl>
            <div><dt>{t("settings.appVersion")}</dt><dd>{__ABC_APP_VERSION__}</dd></div>
            <div><dt>{t("settings.methodologyAuthor")}</dt><dd>Davide Mazzanti</dd></div>
            <div><dt>{t("settings.softwareAuthor")}</dt><dd>Maurizio Napolitano</dd></div>
            <div><dt>{t("settings.license")}</dt><dd>AGPL-3.0-or-later</dd></div>
          </dl>
          <p className="settings-hint">{t("settings.licenseNote")}</p>
        </section>
      </div>
    </main>
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
