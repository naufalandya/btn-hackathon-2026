import { createRoot } from 'react-dom/client';
import { Aplikasi } from './Kerangka.tsx';
import './ui/tema.css';
import './ui/kerangka.css';
import './ui/komponen.css';

createRoot(document.getElementById('root')!).render(<Aplikasi />);
