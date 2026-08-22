import { getMaterials, getChannels, getProfile } from '@/lib/queries';
import ProjectEditor from '@/components/ProjectEditor';

export const dynamic = 'force-dynamic';

export default function NovoProjetoPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Novo projeto</h1>
      <ProjectEditor materials={getMaterials()} channels={getChannels()} profile={getProfile()} />
    </div>
  );
}
