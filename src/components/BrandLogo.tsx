interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export function BrandLogo({ size = 'md', showText = true }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <img
        src="./icon.png"
        alt="Yukla Uz logotipi"
        className={`${iconSize} rounded-2xl shadow-sm object-cover shrink-0`}
        draggable={false}
      />
      {showText && (
        <span className={`${textSize} font-extrabold tracking-tight leading-none`}>
          <span style={{ color: 'var(--brand-red)' }}>YUKLA</span>{' '}
          <span style={{ color: 'var(--text-primary)' }}>UZ</span>
        </span>
      )}
    </div>
  );
}
