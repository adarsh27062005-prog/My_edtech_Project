/**
 * Both chapters are wide paintings. On a phone held upright the stage shrinks to a thin strip,
 * so this covers it and asks the player to turn the phone. Pure CSS decides when it shows
 * (see `.turn-sideways` in globals.css), so it appears and goes away the moment the phone turns.
 */
export function TurnSideways() {
  return (
    <div className="turn-sideways" role="alert">
      <svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true" className="turn-sideways-phone">
        <rect x="20" y="6" width="24" height="44" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="32" cy="44" r="2" fill="currentColor" />
        <path d="M50 52 a18 18 0 0 1 -18 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M35 56 l-3 4 l4 3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p className="turn-sideways-title">Turn your phone sideways</p>
      <p className="turn-sideways-note">The game is a wide picture, and it needs the whole screen.</p>
    </div>
  );
}
