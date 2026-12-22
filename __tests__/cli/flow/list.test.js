import {
  runCLI,
  setupIntegrationServer,
  teardownIntegrationServer,
  receivedRequests
} from '../../utils'

const flowTest = {
  uuid: 'b1f7c0de',
  name: 'Open menu',
  url: 'https://example.com/',
  status: 'completed',
  isPrivate: true,
  createdAt: '2026-12-22T01:00:00',
  device: null,
  connection: null,
  location: { emoji: '🇦🇺', shortName: 'Sydney' }
}
const pageInfo = {
  hasPreviousPage: false,
  hasNextPage: true,
  startCursor: 'MQ',
  endCursor: 'Mg'
}

describe('flow list', () => {
  beforeEach(
    async () =>
      await setupIntegrationServer({
        data: {
          organisation: {
            flowTests: {
              pageInfo,
              edges: [
                { node: flowTest },
                { node: { ...flowTest, uuid: 'c2a8d1ef', name: null } }
              ]
            }
          }
        }
      })
  )
  afterAll(async () => await teardownIntegrationServer())

  test('lists Flow Tests', async () => {
    const out = await runCLI({ args: 'flow list --count=2 --cursor=MQ' })
    expect(out).toMatchSnapshot()

    const [{ variables }] = receivedRequests()
    expect(variables).toEqual({ count: 2, cursor: 'MQ' })
  })

  test('returns JSON', async () => {
    const out = await runCLI({ args: 'flow list --json' })
    expect(JSON.parse(out).flowTests).toHaveLength(2)
  })
})
