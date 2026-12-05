import { AlertTriangle } from 'lucide-react';

interface ConfigNoticeProps {
  message: string;
}

export function ConfigNotice({ message }: ConfigNoticeProps) {
  return (
    <div
      role="alert"
      className="rounded-lg bg-surface-container-high border border-warning/60 p-4 flex items-start gap-3 text-left"
    >
      <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex flex-col gap-1.5">
        <p className="font-title text-title-md text-on-surface">
          Configuração do Supabase pendente
        </p>
        <p className="font-body text-body-md text-on-surface-variant">
          {message}
        </p>
        <p className="font-body text-body-md text-on-surface-variant">
          Consulte o arquivo <code className="font-mono text-primary">GUIA_DE_CONFIGURACAO.md</code> para cadastrar as variáveis <code className="font-mono text-primary">VITE_SUPABASE_URL</code> e <code className="font-mono text-primary">VITE_SUPABASE_ANON_KEY</code> no Netlify ou no arquivo <code className="font-mono text-primary">.env</code> local.
        </p>
      </div>
    </div>
  );
}
