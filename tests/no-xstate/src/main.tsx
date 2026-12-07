import { createRoot } from 'react-dom/client';
import { Glimse } from 'glimse';
import { Door } from './door';

createRoot(document.getElementById('root')!).render(
  <>
    <Door delay={500} />
    <Glimse />
  </>,
);
