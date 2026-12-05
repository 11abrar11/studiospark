import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { HomePage } from '../features/home/HomePage';
import { CreateProjectPage } from '../features/brief/CreateProjectPage';
import { ProjectLibrary } from '../features/projects/ProjectLibrary';
import { ReleaseWorkspace } from '../features/release/ReleaseWorkspace';
import { SettingsPage } from '../features/settings/SettingsPage';
import { HelpPage } from '../features/help/HelpPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <AppShell title="Creative Studio" showCreateAction={false}>
              <HomePage />
            </AppShell>
          }
        />
        <Route
          path="/create"
          element={
            <AppShell title="Create Release">
              <CreateProjectPage />
            </AppShell>
          }
        />
        <Route
          path="/projects"
          element={
            <AppShell title="My Projects">
              <ProjectLibrary />
            </AppShell>
          }
        />
        <Route
          path="/sample"
          element={
            <AppShell title="Sample Release Studio">
              <ReleaseWorkspace mode="sample" />
            </AppShell>
          }
        />
        <Route
          path="/workspace/:projectId"
          element={
            <AppShell title="Release Workspace">
              <ReleaseWorkspace mode="project" />
            </AppShell>
          }
        />
        <Route
          path="/settings"
          element={
            <AppShell title="Settings">
              <SettingsPage />
            </AppShell>
          }
        />
        <Route
          path="/help"
          element={
            <AppShell title="Help & About">
              <HelpPage />
            </AppShell>
          }
        />
        <Route
          path="*"
          element={
            <AppShell title="StudioSpark">
              <HomePage />
            </AppShell>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
