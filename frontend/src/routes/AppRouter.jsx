import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout.jsx';
import { MetadataConfigPage } from '../pages/MetadataConfigPage.jsx';
import { UploadDocumentPage } from '../pages/UploadDocumentPage.jsx';
import { SearchDocumentsPage } from '../pages/SearchDocumentsPage.jsx';
import { DocumentViewerPage } from '../pages/DocumentViewerPage.jsx';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<MetadataConfigPage />} />
        <Route path="upload" element={<UploadDocumentPage />} />
        <Route path="search" element={<SearchDocumentsPage />} />
        <Route path="documents/:id" element={<DocumentViewerPage />} />
      </Route>
    </Routes>
  );
}
