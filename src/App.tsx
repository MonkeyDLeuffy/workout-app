import { HashRouter, Route, Routes } from 'react-router-dom';

export default function App() {
  return (
    <HashRouter>
      <main className="app">
        <Routes>
          <Route path="*" element={<h1>Workout</h1>} />
        </Routes>
      </main>
    </HashRouter>
  );
}
