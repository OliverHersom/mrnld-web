import {project} from './project'
import {aboutPage, contactPage, homePage, siteSettings} from './pages'

export const schemaTypes = [project, homePage, aboutPage, contactPage, siteSettings]

/** One document each, opened directly from the sidebar (see structure.ts). */
export const SINGLETONS = ['homePage', 'aboutPage', 'contactPage', 'siteSettings']
