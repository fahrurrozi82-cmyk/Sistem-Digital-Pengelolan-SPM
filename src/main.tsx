import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initEmbedMode} from './utils/embedMode.ts';

initEmbedMode();

createRoot(document.getElementById('root')!).render(<App />);

