import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './lib/i18n.tsx';
import { TextScaleProvider } from './lib/text-scale.tsx';
import { ThemeProvider } from './lib/theme.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <LanguageProvider>
      <TextScaleProvider>
        <App />
      </TextScaleProvider>
    </LanguageProvider>
  </ThemeProvider>,
);
