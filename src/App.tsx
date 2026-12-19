import { HashRouter, Route, Routes } from 'react-router-dom';
import Home from './screens/Home';
import Workout from './screens/Workout';

export default function App() {
  return (
    <HashRouter>
      <main className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
