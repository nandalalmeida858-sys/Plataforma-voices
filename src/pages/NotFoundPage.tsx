import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';

export function NotFoundPage() {
  return (
    <main className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-md bg-surface-container-low rounded-lg p-6 border border-outline-variant/40 flex flex-col items-center text-center gap-4 animate-surface-enter">
        <div className="w-14 h-14 rounded-full bg-surface-container-high text-primary flex items-center justify-center">
          <Icon name="explore_off" className="text-3xl" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-sm text-on-surface">Página não encontrada</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            O endereço acessado não existe no Vozes. Use o botão abaixo para voltar com segurança.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 min-h-12 w-full px-5 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <Icon name="home" className="text-xl" />
          <span>Ir para o início</span>
        </Link>
      </div>
    </main>
  );
}
