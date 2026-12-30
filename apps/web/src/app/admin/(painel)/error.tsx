'use client';

export default function PanelError({ reset }: { reset: () => void }) {
  return (
    <main className="wrap narrow">
      <h1>Não foi possível carregar</h1>
      <p>O banco pode estar acordando. Espere alguns segundos e tente de novo.</p>
      <div><button className="btn" onClick={() => reset()}>Tentar de novo</button></div>
    </main>
  );
}
