import { cardClass, cardLimeClass } from './classes';

type CardProps = { children: React.ReactNode; className?: string; tone?: 'default' | 'lime' };

export function Card({ children, className = '', tone = 'default' }: CardProps) {
  return <div className={`${tone === 'lime' ? cardLimeClass : cardClass} p-6 ${className}`.trim()}>{children}</div>;
}

export function CardTitle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-lg font-medium text-ink ${className}`.trim()}>{children}</h2>;
}
