import express from 'express'
import { execa } from 'execa'

const runCLIWithExitCode = async ({ args = '' }) => {
  const { stdout, exitCode } = await execa(`calibre ${args}`, {
    shell: true,
    reject: false
  })
  return { stdout, exitCode }
}

const runCLI = async ({ args = '', testForError = false }) => {
  try {
    const { stdout, stderr } = await execa(`calibre ${args}`, {
      shell: true
    })
    if (testForError) return stderr
    return stdout
  } catch (error) {
    return error.stderr
  }
}

let server = null
let requests = []

const receivedRequests = () => requests

const setupIntegrationServer = (
  mockResponse = { error: 'No mock response', data: null },
  status = 200
) => {
  return new Promise((resolve, reject) => {
    if (server) {
      server.close(() => {
        startServer(mockResponse, status, resolve, reject)
      })
    } else {
      startServer(mockResponse, status, resolve, reject)
    }
  })
}

const startServer = (mockResponse, status, resolve, reject) => {
  try {
    requests = []

    const app = express()
    app.use(express.json())

    app.post('/graphql', (req, res) => {
      requests.push(req.body)
      res.status(status).json(mockResponse)
    })

    server = app.listen(5678, err => {
      if (err) {
        reject(err)
      } else {
        resolve(true)
      }
    })

    server.on('error', err => {
      reject(err)
    })
  } catch (error) {
    reject(error)
  }
}

const teardownIntegrationServer = () => {
  return new Promise(resolve => {
    if (server) {
      server.close(err => {
        if (err && err.code !== 'ERR_SERVER_NOT_RUNNING') {
          console.error('Error closing server:', err)
        }
        server = null
        resolve(true)
      })
    } else {
      resolve(true)
    }
  })
}

export {
  runCLIWithExitCode,
  runCLI,
  setupIntegrationServer,
  teardownIntegrationServer,
  receivedRequests
}
