export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 bg-pitch px-6 py-8 text-bone md:px-10">
      <span>Edward Lee © {new Date().getFullYear()}</span>
      <a
        href="https://github.com/3ddw1nn"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline-offset-4 hover:underline"
      >
        GitHub
      </a>
    </footer>
  );
}
