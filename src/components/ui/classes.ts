// Class recipes shared by the ui components and by links styled as buttons.
// Colours come only from the tokens in src/app/globals.css.

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
/** Same ring for dark backgrounds, where the brand green would not show. */
export const focusRingOnDark = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'lime';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover',
  outline: 'border border-line-strong bg-surface text-ink hover:bg-sunken',
  ghost: 'text-ink-soft hover:bg-sunken',
  danger: 'border border-bad-line bg-surface text-bad hover:bg-bad-soft',
  lime: 'bg-lime text-on-lime hover:bg-lime-strong',
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs',
  md: 'h-10 px-5 text-[13px]',
  lg: 'h-12 px-6 text-sm',
};

/** One pill shape for every button and button-styled link. */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md') {
  return `inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANT[variant]} ${BUTTON_SIZE[size]} ${variant === 'lime' ? focusRingOnDark : focusRing}`;
}

export const cardClass = 'rounded-2xl border border-line bg-surface';
export const cardLimeClass = 'rounded-2xl bg-lime text-on-lime';

export const inputClass = `h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 transition-colors duration-150 focus:border-brand focus:outline-none focus:ring-2 focus:ring-lime/60`;
export const labelClass = 'block text-xs font-semibold text-ink-soft';
