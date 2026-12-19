import { HashRouter, Route, Routes } from 'react-router-dom';
import Bodyweight from './screens/Bodyweight';
import ExerciseHistory from './screens/ExerciseHistory';
import Home from './screens/Home';
import Progress from './screens/Progress';
import ProgramEditor from './screens/ProgramEditor';
import Settings from './screens/Settings';
import Workout from './screens/Workout';

export default function App() {
  return (
    <HashRouter>
      <main className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="/history/:exerciseId" element={<ExerciseHistory />} />
          <Route path="/bodyweight" element={<Bodyweight />} />
          <Route path="/program" element={<ProgramEditor />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
