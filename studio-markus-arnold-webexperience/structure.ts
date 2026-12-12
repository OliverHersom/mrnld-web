import type {StructureResolver} from 'sanity/structure'

/* Sidebar: Projects, then one fixed document per page and the site settings. */
const singleton = (S: Parameters<StructureResolver>[0], type: string, title: string) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type).title(title))

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem('project').title('Projects'),
      S.divider(),
      singleton(S, 'homePage', 'Home page'),
      singleton(S, 'aboutPage', 'About page'),
      singleton(S, 'contactPage', 'Contact page'),
      S.divider(),
      singleton(S, 'siteSettings', 'Site settings'),
    ])
