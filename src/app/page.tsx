import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getProfile, getProjects } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default function Home() {
  const profile = getProfile();
  if (!profile.onboarded) redirect('/onboarding');

  const projects = getProjects();

  return (
    <div className="space-y-6">
      <header className="text-center space-y-2 pt-2 pb-2">
        <p className="text-5xl" aria-hidden>🦊</p>
        <h1 className="text-3xl font-extrabold tracking-tight">CavFoxy Ink</h1>
        <p className="text-cinza">Projetos e desenhos autorais de tatuagem</p>
      </header>

      {projects.length === 0 ? (
        <div className="stitch-fox bg-carvao/60 p-8 text-center space-y-3">
          <p className="text-4xl" aria-hidden>🖋️</p>
          <p className="font-semibold text-lg">Nenhum projeto ainda</p>
          <p className="text-cinza">Cadastre o primeiro projeto e comece o portfólio.</p>
          <Link href="/projetos/novo" className="btn-primary">Criar primeiro projeto</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projetos/${p.id}`}
              className="card group relative aspect-square overflow-hidden"
            >
              {p.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/fotos/${p.photo}`}
                  alt={p.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="h-full w-full bg-tinta stitch flex items-center justify-center text-3xl" aria-hidden>🖋️</div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent px-3 py-2.5">
                <p className="font-bold text-sm truncate">{p.name}</p>
                <p className="text-xs text-papel/70">{p.sessions > 1 ? `${p.sessions} sessões` : '1 sessão'}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex justify-center pt-2">
        <Link href="/projetos/novo" className="btn-fox">+ Novo projeto</Link>
      </div>
    </div>
  );
}
