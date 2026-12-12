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
        'The tiles fill a block row by row (top-left first) that repeats endlessly. Its shape follows the number of tiles: ' +
        '9 → 3×3, 12 → 4×3, 16 → 4×4, 10 → 5×2, 8 → 4×2. The intro lands on the tile in the middle of the block ' +
        '(tile 5 of 9, tile 7 of 12, tile 11 of 16). Counts that fill a block evenly look best.',
      validation: (rule) => rule.min(6).warning('With fewer than 6 tiles the same images repeat right next to each other'),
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
      description: 'Three images that flicker in the intro before it lands on the middle tile of the grid.',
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
