import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: '1wmwmo8c',
    dataset: 'production'
  },
  // hosted Studio: https://markus-arnold.sanity.studio (npm run deploy)
  studioHost: 'markus-arnold',
  deployment: {
    appId: 'doelsvcax1ji6a25hyqvm352',
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
})
