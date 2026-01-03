"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[hsl(0,0%,10%)] text-[hsl(0,0%,98%)] font-sans antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center">
          <h1 className="text-4xl font-light tracking-tight lowercase">
            something went wrong
          </h1>
          <p className="mt-2 text-[hsl(0,0%,64%)] lowercase">
            a critical error occurred
          </p>
          <button
            onClick={reset}
            className="mt-6 rounded-md border border-[hsl(0,0%,18%)] bg-transparent px-4 py-2 text-sm lowercase hover:bg-[hsl(0,0%,16%)]"
          >
            try again
          </button>
        </div>
      </body>
    </html>
  );
}
