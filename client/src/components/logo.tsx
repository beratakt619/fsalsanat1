interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeMap = {
    sm: { container: 'h-14 w-14' },
    md: { container: 'h-24 w-24' },
    lg: { container: 'h-36 w-36' },
  };

  const config = sizeMap[size];

  return (
    <div
      className={`rounded-full ${config.container} bg-gradient-to-br from-pink-500/50 via-magenta-500/50 to-cyan-400/50 border-2 border-pink-300/80 dark:border-pink-400/70 backdrop-blur-xl overflow-hidden flex items-center justify-center flex-shrink-0 shadow-2xl hover:shadow-3xl transition-shadow duration-300 ${className}`}
      style={{
        boxShadow: '0 0 60px rgba(236, 72, 153, 0.6), 0 0 30px rgba(168, 85, 247, 0.4), inset 0 0 30px rgba(255, 255, 255, 0.1)',
      }}
    >
      <img
        src="/logo-final.png"
        alt="FSAL Logo"
        className="w-full h-full object-cover"
        style={{ imageRendering: 'high-quality' }}
      />
    </div>
  );
}
