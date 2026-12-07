import { useTranslation } from 'react-i18next';
import { useGame } from './GameContext';
import { href, type Route } from './router';

export function TopBar({ current }: { current: Route['name'] }) {
  const { t } = useTranslation();
  const { dueCount } = useGame();
  const link = (name: Route['name'], to: string, label: string, badge?: number) => (
    <a className={`topbar-link${current === name ? ' active' : ''}`} href={to} aria-current={current === name ? 'page' : undefined}>
      {label}
      {badge ? <> <span className="badge-count">{badge}</span></> : null}
    </a>
  );

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href={href.map()}>
          <span className="brand-tile azulejo" aria-hidden="true" />
          De cero a experto
        </a>
        <nav aria-label="Main">
          {link('map', href.map(), t('nav.journey'))}
          {link('garden', href.garden(), t('nav.garden'), dueCount)}
          {link('settings', href.settings(), t('nav.settings'))}
        </nav>
      </div>
    </header>
  );
}
