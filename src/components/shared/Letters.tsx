/** Text whose letters rise into place one after another when the page loads. */
export function Letters({ children, delay = 0 }: { children: string; delay?: number }) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden className="letters">
        {[...children].map((letter, i) => (
          <span key={i} style={{ animationDelay: `${delay + i * 0.035}s` }}>
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}
