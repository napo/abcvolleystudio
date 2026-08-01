import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./AppShell";
import { CardDetailPage } from "../features/card-detail/CardDetailPage";
import { CatalogPage } from "../features/catalog/CatalogPage";
import { ImportReviewPage } from "../features/import-review/ImportReviewPage";
import { MethodologyPage } from "../features/methodology/MethodologyPage";
import { SessionComposerPage } from "../features/session-composer/SessionComposerPage";
import { SettingsBackupPage } from "../features/settings-backup/SettingsBackupPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <CatalogPage /> },
      { path: "cards/:cardId", element: <CardDetailPage /> },
      { path: "sessions", element: <SessionComposerPage /> },
      { path: "methodology", element: <MethodologyPage /> },
      { path: "review", element: <ImportReviewPage /> },
      { path: "review/:cardId", element: <ImportReviewPage /> },
      { path: "settings", element: <SettingsBackupPage /> },
    ],
  },
]);
