import {
  runCLI,
  setupIntegrationServer,
  teardownIntegrationServer
} from '../../utils'

import completedInteractionTest from '../../fixtures/completedInteractionTest.json'

describe('test download-artifacts', () => {
  afterAll(async () => await teardownIntegrationServer())

  test.each([[''], ['--json']])(
    'rejects an Interaction Test %s',
    async flag => {
      await setupIntegrationServer(completedInteractionTest)
      const out = await runCLI({
        args: `test download-artifacts b1f7c0de ${flag}`,
        testForError: true
      })
      expect(out).toContain('only supports Single Page Tests')
    }
  )

  test('reports an unknown test', async () => {
    await setupIntegrationServer({
      data: { organisation: { singlePageTest: null, interactionTest: null } }
    })
    const out = await runCLI({
      args: 'test download-artifacts unknown',
      testForError: true
    })
    expect(out).toContain('Test not found')
  })
})
