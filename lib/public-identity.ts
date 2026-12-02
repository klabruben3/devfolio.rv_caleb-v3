// The same stable entity IDs are used by the company profile and personal site.
export const publicIdentity = {
  personId: 'https://klab.nullorigin.tech/#person',
  organizationId: 'https://nullorigin.tech/#organization',
  companyProfile: 'https://nullorigin.tech/company',
  portfolioOrigin: 'https://klab.nullorigin.tech',
};
export const person = {
  '@type': 'Person', '@id': publicIdentity.personId, name: 'Ruben Caleb',
  url: publicIdentity.portfolioOrigin + '/', jobTitle: 'Full-stack Software Engineer | Founder & CEO, Null Origin',
  description: 'Full-stack software engineer and Founder & CEO of Null Origin, building practical applications, data workflows and grounded AI integrations.',
  worksFor: {'@id': publicIdentity.organizationId},
  sameAs: ['https://github.com/klabruben3', 'https://www.linkedin.com/in/ruben-caleb-software-developer/'],
};
export const organization = {
  '@type': 'Organization', '@id': publicIdentity.organizationId,
  name: 'Null Origin', legalName: 'NULL ORIGIN (PTY) LTD',
  url: 'https://nullorigin.tech/', foundingDate: '2026-10-07',
  founder: {'@id': publicIdentity.personId},
};
export const publicGraph = {'@context': 'https://schema.org', '@graph': [person, organization]};
export const publicPaths = ['/', '/thinking', '/timeline', '/projects', '/ideas', '/technologies', '/notebook'];
