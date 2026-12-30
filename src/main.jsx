import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-900.css';
import './styles.css';
import App from './ui/App.jsx';

createRoot(document.getElementById('root')).render(<App />);
