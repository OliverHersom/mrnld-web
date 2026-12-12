import {defineArrayMember, defineField, defineType} from 'sanity'
import {ProjectsIcon} from '@sanity/icons/Projects'

/** An image with required alt text and hotspot/crop (reused by every image field below). */
const altImage = (name: string, title?: string, description?: string) =>
  defineField({
    name,
    ...(title ? {title} : {}),
    ...(description ? {description} : {}),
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

/** A chapter's text (challenge, solution, result): one entry per paragraph, in that chapter's tab. */
const paragraphs = (name: 'challenge' | 'solution' | 'result', title: string, description: string) =>
  defineField({
    name,
    title,
    group: name,
    type: 'array',
    description,
    of: [defineArrayMember({type: 'text', rows: 4})],
  })

/* The tabs follow the case study from top to bottom: the hero (Overview), then the three
   chapters. Anything left empty is simply not shown on the site. */
export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  icon: ProjectsIcon,
  groups: [
    {name: 'overview', title: 'Overview', default: true},
    {name: 'challenge', title: '1 · Challenge'},
    {name: 'solution', title: '2 · Solution'},
    {name: 'result', title: '3 · Result'},
  ],
  fieldsets: [
    {name: 'image', title: 'Hero & grid', description: 'The image on the home grid and at the top of the case study.'},
    {name: 'facts', title: 'Facts', description: 'Shown in a row under the title.', options: {columns: 2}},
    {name: 'tags', title: 'Tags'},
    {name: 'settings', title: 'Settings', options: {collapsible: true, collapsed: true}},
  ],
  // new projects go to the end of the list
  initialValue: async (_params, {getClient}) => ({
    orderNumber:
      ((await getClient({apiVersion: '2026-12-12'}).fetch<number | null>(
        'math::max(*[_type == "project" && defined(orderNumber)].orderNumber)',
      )) ?? 0) + 1,
  }),
  fields: [
    /* ---------- Overview: everything in the hero ---------- */
    defineField({
      name: 'title',
      type: 'string',
      group: 'overview',
      description: 'The big title of the case study, e.g. "Smart Strength Machines".',
      validation: (rule) => rule.required(),
    }),
    {
      ...altImage(
        'heroImage',
        'Hero & grid image',
        'One image for both: the project’s tile on the home grid and the big image at the top of the case study. ' +
          'Use the hotspot to keep the important part in view, since the grid shows it square.',
      ),
      group: 'overview',
      fieldset: 'image',
      validation: (rule) => rule.required().error('Every project needs an image for the grid and the case study'),
    },
    defineField({
      name: 'gridImages',
      title: 'More grid tiles',
      type: 'array',
      group: 'overview',
      fieldset: 'image',
      description:
        'Optional: more tiles for this project on the home grid, e.g. other products from it. ' +
        'Every tile opens this case study.',
      of: [
        defineArrayMember({
          name: 'gridImage',
          type: 'object',
          fields: [
            altImage('image'),
            defineField({
              name: 'label',
              type: 'string',
              description: 'Tile name, if it differs from the project’s grid name, e.g. "Huawei MateView".',
            }),
            defineField({name: 'year', type: 'string', description: 'Only if it differs from the project’s year.'}),
          ],
          validation: (rule) =>
            rule.custom((v: {image?: {asset?: unknown}} | undefined) => (v?.image?.asset ? true : 'Add an image')),
          preview: {select: {title: 'label', subtitle: 'year', media: 'image'}},
        }),
      ],
    }),
    defineField({
      name: 'shortTitle',
      title: 'Grid name',
      type: 'string',
      group: 'overview',
      fieldset: 'image',
      description: 'The name on the grid tile and in the menu, e.g. "EGYM Smart Strength". Empty: brand + title.',
    }),

    defineField({
      name: 'brand',
      type: 'string',
      group: 'overview',
      fieldset: 'facts',
      validation: (rule) => rule.required(),
      description: 'e.g. EGYM, Sennheiser, Qbo',
    }),
    defineField({
      name: 'client',
      type: 'string',
      group: 'overview',
      fieldset: 'facts',
      description: 'Only if it differs from the brand (e.g. Tchibo for Qbo). Shown on the grid tile.',
    }),
    defineField({
      name: 'year',
      type: 'string',
      group: 'overview',
      fieldset: 'facts',
      description: 'A year or a range, e.g. "2018 – 2019". The site shows the last year.',
    }),
    defineField({name: 'role', type: 'string', group: 'overview', fieldset: 'facts', description: 'e.g. Senior Designer'}),
    defineField({name: 'studio', type: 'string', group: 'overview', fieldset: 'facts', description: 'e.g. Phoenix Design'}),

    defineField({
      name: 'scope',
      title: 'Scope tags',
      type: 'array',
      group: 'overview',
      fieldset: 'tags',
      description: 'Short tags under the case study title, e.g. Research, Ideation, CMF. Keep each to one or two words.',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
    }),
    defineField({
      name: 'coreTags',
      title: 'Grid tags',
      type: 'array',
      group: 'overview',
      fieldset: 'tags',
      description: 'Up to 3 tags shown on the grid tile when hovering, e.g. ID, CMF, UX.',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      validation: (rule) => rule.max(3).unique(),
    }),
    defineField({
      name: 'awards',
      type: 'array',
      group: 'overview',
      description: 'One award per entry, e.g. "Red Dot Design Award 2015". Shown in the Challenge chapter.',
      of: [defineArrayMember({type: 'string'})],
    }),

    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      group: 'overview',
      fieldset: 'settings',
      options: {source: (doc) => [doc.brand, doc.title].filter(Boolean).join(' ')},
      validation: (rule) => rule.required(),
      description: 'Click Generate. Used internally to open the case study.',
    }),
    defineField({
      name: 'orderNumber',
      title: 'Order',
      type: 'number',
      group: 'overview',
      fieldset: 'settings',
      description: 'Position in the project list and on the grid; "Next project" follows it. New projects go last.',
    }),
    defineField({
      name: 'tagline',
      type: 'string',
      group: 'overview',
      fieldset: 'settings',
      deprecated: {reason: 'No longer shown on the site.'},
      readOnly: true,
      hidden: ({value}) => value === undefined,
    }),

    /* ---------- 1 · Challenge ---------- */
    paragraphs('challenge', 'Challenge', 'What the task was. One entry per paragraph.'),
    defineField({
      name: 'imageSection',
      title: 'Image section',
      type: 'array',
      group: 'challenge',
      description:
        'One or two images after the Challenge text. ' +
        'Empty: the first gallery image is used here instead (and left out of the gallery).',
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

    /* ---------- 2 · Solution ---------- */
    paragraphs('solution', 'Solution', 'How it was solved. One entry per paragraph.'),
    defineField({
      name: 'features',
      type: 'array',
      group: 'solution',
      description: 'Highlights of the solution, each with a title, text and image.',
      of: [
        defineArrayMember({
          name: 'feature',
          type: 'object',
          fields: [
            defineField({name: 'label', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'meta', type: 'string', description: 'Optional small line above the text, e.g. "Released 2021".'}),
            defineField({name: 'text', type: 'text', rows: 4}),
            altImage('image'),
          ],
          preview: {select: {title: 'label', subtitle: 'text', media: 'image'}},
        }),
      ],
    }),

    /* ---------- 3 · Result ---------- */
    paragraphs('result', 'Result', 'What came out of it. One entry per paragraph.'),
    defineField({
      name: 'video',
      type: 'object',
      group: 'result',
      description: 'Optional short clip after the Result text; plays once. Keep it small (a few MB).',
      fields: [
        defineField({name: 'file', type: 'file', options: {accept: 'video/mp4'}}),
        defineField({name: 'alt', title: 'Description', type: 'string'}),
        defineField({name: 'aspectRatio', type: 'string', description: 'Width / height, e.g. "1280 / 768".'}),
      ],
    }),
    defineField({
      name: 'gallery',
      type: 'array',
      group: 'result',
      description: 'Images at the end of the case study.',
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
  ],
  orderings: [{title: 'Order', name: 'order', by: [{field: 'orderNumber', direction: 'asc'}]}],
  preview: {
    select: {title: 'title', subtitle: 'brand', media: 'heroImage'},
  },
})

export {altImage}
