export function FSALBranding() {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {/* F Letter Box */}
      <div className="relative h-14 w-14 sm:h-16 sm:w-16 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{
          background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.7), rgba(168, 85, 247, 0.7), rgba(34, 211, 238, 0.7))',
          boxShadow: '0 0 50px rgba(236, 72, 153, 0.6), 0 0 25px rgba(168, 85, 247, 0.4), inset 0 0 30px rgba(255, 255, 255, 0.15)',
          backdropFilter: 'blur(10px)',
          border: '2px solid rgba(236, 72, 153, 0.5)',
        }}
      >
        <span className="text-3xl sm:text-4xl font-serif font-black bg-gradient-to-br from-white via-pink-100 to-cyan-100 dark:from-cyan-100 dark:via-pink-200 dark:to-white bg-clip-text text-transparent drop-shadow-lg" style={{ letterSpacing: '0.05em' }}>F</span>
      </div>

      {/* FSAL Sanat Text */}
      <div className="hidden sm:flex flex-col">
        <h1 className="text-2xl md:text-3xl font-serif font-black bg-gradient-to-r from-pink-600 via-magenta-600 to-cyan-600 dark:from-pink-300 dark:via-magenta-300 dark:to-cyan-300 bg-clip-text text-transparent" style={{ letterSpacing: '0.08em' }}>FSAL SANAT</h1>
        <p className="text-xs md:text-sm font-semibold tracking-widest bg-gradient-to-r from-pink-500 to-cyan-500 dark:from-pink-400 dark:to-cyan-400 bg-clip-text text-transparent">GALERİSİ</p>
      </div>
    </div>
  );
}
