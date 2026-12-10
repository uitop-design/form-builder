import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { BuilderPage } from './pages/BuilderPage';
import { FormsPage } from './pages/FormsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PublicFormPage } from './pages/PublicFormPage';
import { ResponsesPage } from './pages/ResponsesPage';
import { SummaryPage } from './pages/SummaryPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/f/:slug" element={<PublicFormPage />} />
        <Route element={<Layout />}>
          <Route index element={<FormsPage />} />
          <Route path="forms/:id" element={<Navigate to="edit" replace />} />
          <Route path="forms/:id/edit" element={<BuilderPage />} />
          <Route path="forms/:id/responses" element={<ResponsesPage />} />
          <Route path="forms/:id/summary" element={<SummaryPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
