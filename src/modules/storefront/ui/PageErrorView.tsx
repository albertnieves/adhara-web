import { buttonClass, Heading } from '@/components/ui';

/**
 * Fallo interno de la tienda (DECISIONS §211). Los textos llegan de fuera: si
 * falla el documento entero, no hay mensajes de next-intl.
 */
export function PageErrorView({
  title,
  body,
  retryLabel,
  homeLabel,
  homeHref,
  onRetry,
}: {
  title: string;
  body: string;
  retryLabel: string;
  homeLabel: string;
  homeHref: string;
  onRetry: () => void;
}) {
  return (
    <main className="mx-auto max-w-[90rem] px-5 pt-36 pb-28 sm:px-10 sm:pt-44 sm:pb-36">
      <div role="alert" className="max-w-xl">
        <Heading level={1} size="h1">
          {title}
        </Heading>
        <p className="text-fg-muted mt-6 max-w-md leading-relaxed">{body}</p>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          className={buttonClass('primary', 'lg')}
        >
          {retryLabel}
        </button>
        {/* Carga completa: tras un fallo, se empieza de cero. */}
        <a href={homeHref} className={buttonClass('outline', 'lg')}>
          {homeLabel}
        </a>
      </div>
    </main>
  );
}
