import { notFound } from 'next/navigation';
import { getMaterials, getChannels, getProfile, getProject, getProjectBom } from '@/lib/queries';
import ProjectEditor from '@/components/ProjectEditor';

export const dynamic = 'force-dynamic';

export default function ProjetoPage({ params }: { params: { id: string } }) {
  const project = getProject(Number(params.id));
  if (!project) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{project.name}</h1>
      <ProjectEditor
        project={project}
        initialBom={getProjectBom(project.id)}
        materials={getMaterials(true)}
        channels={getChannels()}
        profile={getProfile()}
      />
    </div>
  );
}
