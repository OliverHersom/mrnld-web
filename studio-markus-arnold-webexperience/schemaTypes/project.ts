import {defineArrayMember, defineField, defineType} from 'sanity'
import {ProjectsIcon} from '@sanity/icons/Projects'

/** An image with required alt text and hotspot/crop (reused by every image field below). */
const altImage = (name: string, title?: string) =>
  defineField({
    name,
    ...(title ? {title} : {}),
    type: 'image',
    options: {hotspot: true},
    fields: [
      defineField({
        name: 'alt',
        title: 'Alternative text',
        type: 'string',
        description: 'Describe the image for screen readers and search engines.',
        validation: (rule) => rule.required().warning('Alt text helps accessibility and SEO'),
      }),
    ],
  })

const paragraphs = (name: string, description: string) =>
  defineField({
    name,
    type: 'array',
    description,
    of: [defineArrayMember({type: 'text', rows: 4})],
  })

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  icon: ProjectsIcon,
  groups: [
    {name: 'overview', title: 'Overview', default: true},
    {name: 'story', title: 'Case study'},
    {name: 'media', title: 'Media'},
  ],
  fields: [
    defineField({name: 'title', type: 'string', group: 'overview', validation: (rule) => rule.required(),
      description: 'Case title, e.g. "Smart Strength Machines".'}),
    defineField({name: 'brand', type: 'string', group: 'overview', validation: (rule) => rule.required(),
      description: 'The brand the case is shown under (EGYM, Sennheiser, Qbo …).'}),
    defineField({name: 'client', type: 'string', group: 'overview',
      description: 'Only if the client differs from the brand (e.g. Tchibo for Qbo).'}),
    defineField({name: 'slug', type: 'slug', group: 'overview', options: {source: 'brand'},
      validation: (rule) => rule.required(), description: 'Used to link grid tiles to this case.'}),
    defineField({name: 'shortTitle', type: 'string', group: 'overview',
      description: 'Short name for lists like the footer, e.g. "EGYM Smart Strength".'}),
    defineField({name: 'orderNumber', type: 'number', group: 'overview',
      description: 'Order of the cases ("Next project" follows it).'}),
    defineField({
      name: 'tagline',
      type: 'string',
      group: 'overview',
      deprecated: {reason: 'No longer shown on the site: the hero now shows Client, Brand and Year.'},
      readOnly: true,
      hidden: ({value}) => value === undefined,
    }),
    defineField({name: 'year', type: 'string', group: 'overview', description: 'e.g. "2018 – 2019"'}),
    defineField({name: 'role', type: 'string', group: 'overview'}),
    defineField({name: 'studio', type: 'string', group: 'overview'}),
    defineField({name: 'scope', type: 'array', group: 'overview', of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'}}),
    defineField({
      name: 'coreTags',
      type: 'array',
      group: 'overview',
      description: 'Up to 3 short tags shown on the home grid cards, e.g. ID, CMF, UX.',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      validation: (rule) => rule.max(3).unique(),
    }),
    defineField({name: 'awards', type: 'array', group: 'overview', of: [defineArrayMember({type: 'string'})]}),

    {...altImage('heroImage'), group: 'media'},

    {...paragraphs('challenge', 'One entry per paragraph.'), group: 'story'},
    defineField({
      name: 'imageSection',
      title: 'Image section',
      type: 'array',
      group: 'story',
      description:
        'One or two images shown between Challenge and Solution. ' +
        'Left empty, the first gallery image is used here instead (and left out of the gallery).',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({
              name: 'alt',
              title: 'Alternative text',
              type: 'string',
              validation: (rule) => rule.required().warning('Alt text helps accessibility and SEO'),
            }),
          ],
        }),
      ],
      validation: (rule) => rule.max(2),
    }),
    {...paragraphs('solution', 'One entry per paragraph.'), group: 'story'},
    defineField({
      name: 'features',
      type: 'array',
      group: 'story',
      description: 'Shown in the Solution chapter, each with its own image.',
      of: [
        defineArrayMember({
          name: 'feature',
          type: 'object',
          fields: [
            defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'meta', type: 'string', description: 'Optional line above the text, e.g. "2021 · Released 2021".'}),
            defineField({name: 'text', type: 'text', rows: 4}),
            altImage('image'),
          ],
          preview: {select: {title: 'label', subtitle: 'text', media: 'image'}},
        }),
      ],
    }),
    {...paragraphs('result', 'One entry per paragraph.'), group: 'story'},

    defineField({
      name: 'gallery',
      type: 'array',
      group: 'media',
      description: 'Shown at the end of the Result chapter.',
      of: [
        defineArrayMember({
          name: 'galleryItem',
          type: 'object',
          fields: [
            altImage('image'),
            defineField({
              name: 'size',
              type: 'string',
              initialValue: 'wide',
              options: {
                list: [
                  {title: 'Full width', value: 'wide'},
                  {title: 'Half', value: 'half'},
                  {title: 'Quarter', value: 'quarter'},
                ],
                layout: 'radio',
                direction: 'horizontal',
              },
            }),
          ],
          preview: {select: {title: 'image.alt', subtitle: 'size', media: 'image'}},
        }),
      ],
    }),
    defineField({
      name: 'video',
      type: 'object',
      group: 'media',
      description: 'Optional short clip, plays once in the Result chapter. Keep it small (a few MB).',
      fields: [
        defineField({name: 'file', type: 'file', options: {accept: 'video/mp4'}}),
        defineField({name: 'alt', title: 'Description', type: 'string'}),
        defineField({name: 'aspectRatio', type: 'string', description: 'Width / height, e.g. "1280 / 768".'}),
      ],
    }),
  ],
  orderings: [{title: 'Order', name: 'order', by: [{field: 'orderNumber', direction: 'asc'}]}],
  preview: {
    select: {title: 'title', subtitle: 'brand', media: 'heroImage'},
  },
})

export {altImage}
