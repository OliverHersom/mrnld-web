import {defineArrayMember, defineField, defineType} from 'sanity'
import {HomeIcon} from '@sanity/icons/Home'
import {UserIcon} from '@sanity/icons/User'
import {EnvelopeIcon} from '@sanity/icons/Envelope'
import {CogIcon} from '@sanity/icons/Cog'
import {altImage} from './project'

export const homePage = defineType({
  name: 'homePage',
  title: 'Home page',
  type: 'document',
  icon: HomeIcon,
  fields: [
    defineField({
      name: 'gridTiles',
      type: 'array',
      description:
        'The 9 tiles form a 3×3 block (row by row, top-left first) that repeats endlessly. Tile 5 is the centre the intro lands on.',
      validation: (rule) => rule.length(9).warning('The grid is laid out for exactly 9 tiles'),
      of: [
        defineArrayMember({
          name: 'gridTile',
          type: 'object',
          fields: [
            altImage('image'),
            defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'year', type: 'string'}),
            defineField({
              name: 'project',
              type: 'reference',
              to: [{type: 'project'}],
              description: 'The case study that opens when the tile is clicked.',
            }),
          ],
          preview: {select: {title: 'label', subtitle: 'year', media: 'image'}},
        }),
      ],
    }),
    defineField({
      name: 'introImages',
      type: 'array',
      description: 'Three images that flicker in the intro before it lands on tile 5.',
      validation: (rule) => rule.max(3),
      of: [defineArrayMember({...altImage('image')})],
    }),
  ],
  preview: {prepare: () => ({title: 'Home page'})},
})

export const aboutPage = defineType({
  name: 'aboutPage',
  title: 'About page',
  type: 'document',
  icon: UserIcon,
  fields: [
    defineField({
      name: 'statement',
      type: 'text',
      rows: 3,
      description: 'Follows your name in the big headline, e.g. "is an industrial designer for …".',
    }),
    defineField({name: 'bio', type: 'array', description: 'One entry per paragraph.', of: [defineArrayMember({type: 'text', rows: 3})]}),
    altImage('portrait'),
    defineField({
      name: 'stats',
      title: 'Experience in numbers',
      type: 'array',
      description: 'Rotate through a row of four cells.',
      of: [
        defineArrayMember({
          name: 'stat',
          type: 'object',
          fields: [
            defineField({name: 'figure', type: 'string', description: 'e.g. "+15 years"'}),
            defineField({name: 'description', type: 'string', description: 'e.g. "industry experience"'}),
          ],
          preview: {select: {title: 'figure', subtitle: 'description'}},
        }),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'About page'})},
})

export const contactPage = defineType({
  name: 'contactPage',
  title: 'Contact page',
  type: 'document',
  icon: EnvelopeIcon,
  fields: [
    defineField({name: 'highlight', type: 'string', description: 'Highlighted start of the headline, e.g. "Let’s talk".'}),
    defineField({name: 'statement', type: 'text', rows: 2, description: 'Rest of the headline.'}),
  ],
  preview: {prepare: () => ({title: 'Contact page'})},
})

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  icon: CogIcon,
  fields: [
    defineField({name: 'name', type: 'string', description: 'Your name, used in the intro, headers and footer.',
      validation: (rule) => rule.required()}),
    defineField({name: 'siteTitle', type: 'string', description: 'Browser tab title of the home page.'}),
    defineField({name: 'description', type: 'text', rows: 2, description: 'Search engine description.'}),
    defineField({name: 'email', title: 'E-mail', type: 'string', validation: (rule) => rule.email()}),
    defineField({name: 'linkedinUrl', title: 'LinkedIn URL', type: 'url'}),
  ],
  preview: {prepare: () => ({title: 'Site settings'})},
})
