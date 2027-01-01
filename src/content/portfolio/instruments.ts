import catalogue from './instruments.json';
import { resolveCopy } from './copy';
import { projectById, projectLabel } from './catalog';
import { featuredItems, featuredCopy } from './featured';
import { researchItems, researchCopy } from './research';
import { secondaryProjectCards } from './projects';
import projectCopy from './copy/Projects.json';

function narrative(id: string) {
  const main = featuredItems.find(p => p.projectId === id);
  if (main) return { ...main, status: [featuredCopy.typeLabels[main.type], main.secondaryBadge].filter(Boolean).join(' / '), labels: featuredCopy.stageLabels };
  const paper = researchItems.find(p => p.projectId === id);
  if (paper) return { ...paper, status: researchCopy.typeLabels[paper.type], labels: researchCopy.stageLabels };
  const card = secondaryProjectCards.find(p => p.slug === id);
  if (!card) throw new Error('Missing project overview for ' + id);
  return {title: card.title, subtitle: card.tags.join(', '), status: [card.company,card.status].filter(Boolean).join(" / "), labels: projectCopy.summaryLabels, bullets: card.summary};
}

export const work = resolveCopy(catalogue).map(item => {
  const project = projectById(item.id);
  const title = projectLabel(project);
  const overview = narrative(item.id);
  return {
    ...item,
    title,
    href: project.href,
    overview,
    name: project.displayName,
    search: [title, project.title, project.displayName, item.by, item.description, item.outcome,
      overview.title, overview.subtitle, ...item.parts.flatMap(part => [part.name, part.topic])].filter(Boolean).join(' '),
  };
});

// A compact, shared index lets every reader preserve the active selection.
export const studyIndex = work.map(({id,title,category,search,href})=>({
  id, title, category, search, path:href.startsWith('/') ? href : '/#paper-'+id
}));
