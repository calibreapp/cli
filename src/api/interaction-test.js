import { request } from './graphql.js'
import { oneYearFromNow, waitForResult } from '../utils/tests.js'

const CREATE_MUTATION = `
  mutation CreateInteractionTest($name: String, $url: URL, $location: LocationTag!, $device: DeviceTag, $connection: ConnectionTag, $steps: [InteractionStepInput!]!, $runs: Int, $cookies: [CookieInput!], $headers: [HeaderInput!], $isPrivate: Boolean, $expiresAt: ISO8601DateTime, $blockedHosts: [String!]) {
    createInteractionTest(name: $name, url: $url, location: $location, device: $device, connection: $connection, steps: $steps, runs: $runs, cookies: $cookies, headers: $headers, isPrivate: $isPrivate, expiresAt: $expiresAt, blockedHosts: $blockedHosts) {
      uuid
      name
      url
      status
    }
  }
`

const LIST_QUERY = `
  query ListInteractionTests($count: Int!, $cursor: String) {
    organisation {
      interactionTests(first: $count, after: $cursor) {
        pageInfo {
          hasPreviousPage
          hasNextPage
          endCursor
          startCursor
        }

        edges {
          node {
            uuid
            name
            url
            status
            isPrivate
            createdAt

            device {
              title
            }

            connection {
              title
            }

            location {
              emoji
              shortName
            }
          }
        }
      }
    }
  }
`

const GET_BY_UUID = `
  query GetInteractionTest($uuid: ID!) {
    organisation {
      interactionTest(uuid: $uuid) {
        uuid
        name
        url
        status
        isPrivate
        createdAt

        device {
          title
        }

        connection {
          title
        }

        location {
          name
          emoji
        }

        steps {
          action
          name
          measure
          timeout
          url
          selector
          value
          secret
          key
          modifiers
          waitFor
          condition
          seconds
        }

        metrics {
          index
          action
          name

          metrics {
            name
            median

            values {
              runUuid
              value
            }
          }
        }

        runs {
          uuid
          status
          videoURL
          harURL

          error {
            code
            message
          }

          steps {
            index
            action
            name
            url
            status
            measured
            startTime
            endTime
            screenshotURL
            lighthouseURL

            error {
              code
              message
            }

            measurementError {
              code
              message
            }

            metrics {
              name
              value
            }

            interaction {
              target
              inputDelay
              processingDuration
              presentationDelay
            }
          }
        }
      }
    }
  }
`

const createWithoutLeakingSteps = async variables => {
  try {
    return await request({ query: CREATE_MUTATION, ...variables })
  } catch (e) {
    if (!e.request) throw e
    throw new Error(`Calibre API request failed (Code: ${e.response.status})`)
  }
}

const create = async ({
  name,
  url,
  location,
  device,
  connection,
  steps,
  runs,
  cookies,
  headers,
  isPrivate,
  blockedHosts,
  expiresAt = oneYearFromNow()
}) => {
  const response = await createWithoutLeakingSteps({
    name,
    url,
    location,
    device,
    connection,
    steps,
    runs,
    cookies,
    headers,
    isPrivate,
    expiresAt,
    blockedHosts
  })
  return response.createInteractionTest
}

const waitForTest = uuid => waitForResult(() => getTestByUuid(uuid))

const getList = async ({ count = 25, cursor } = {}) => {
  const response = await request({ query: LIST_QUERY, count, cursor })
  return {
    interactionTests: response.organisation.interactionTests.edges.map(
      edge => edge.node
    ),
    pageInfo: response.organisation.interactionTests.pageInfo
  }
}

const getTestByUuid = async uuid => {
  const response = await request({ query: GET_BY_UUID, uuid })
  return response.organisation.interactionTest
}

export { create, getList, getTestByUuid, waitForTest }
