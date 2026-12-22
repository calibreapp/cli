import cookiefile from 'cookiefile'
import fs from 'fs'

const { CookieMap } = cookiefile

const parseJSONOrFile = value => {
  try {
    return JSON.parse(value)
  } catch {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    return JSON.parse(fs.readFileSync(value, 'utf-8'))
  }
}

const parseCookieJar = cookieJar => {
  if (!cookieJar) return []

  return [...new CookieMap(cookieJar).values()].map(
    ({ name, value, domain, path, httpOnly, https }) => ({
      name,
      value,
      domain,
      path,
      httpOnly,
      secure: https
    })
  )
}

const parseHeaders = headers => {
  if (!headers) return []

  return [].concat(parseJSONOrFile(headers)).map(header => {
    const name = Object.keys(header)[0]
    return {
      name,
      // eslint-disable-next-line security/detect-object-injection
      value: header[name]
    }
  })
}

const parseBlockedHosts = blockedHosts => {
  if (!blockedHosts) return []

  try {
    return [].concat(parseJSONOrFile(blockedHosts))
  } catch {
    return blockedHosts.split(',').map(host => host.trim())
  }
}

const validateExpiresAt = expiresAt => {
  if (expiresAt && isNaN(new Date(expiresAt).valueOf())) {
    throw new Error('Please enter a valid `expiresAt` ISO8601 date time string')
  }
}

const testOptions = {
  device: {
    describe: 'Choose the emulated test device.'
  },
  location: {
    demandOption: true,
    requiresArg: true,
    describe: 'Choose the location for the test.'
  },
  connection: {
    describe: 'Choose the emulated network connection speed.'
  },
  expiresAt: {
    describe:
      'Set a future UTC date time string (ISO8601). After this date, the test will be automatically deleted. (Min=24 hrs, Max=2 years) e.g.: 2025-12-31T23:59:59Z',
    type: 'string',
    default: new Date(Date.now() + 31556952000).toISOString(),
    defaultDescription: 'Default: Expires 1 year from creation date.'
  },
  'cookie-jar': {
    describe:
      'Set cookies by specifying a path to a Netscape formatted cookie jar file.'
  },
  headers: {
    describe:
      'Set HTTP headers by providing a path to a JSON file or a valid JSON key-value pairs.'
  },
  blockedHosts: {
    describe:
      'Block hosts by providing a comma-separated list, a path to a JSON file, or a valid JSON array. Supports wildcards (e.g., "*.example.com").'
  }
}

export {
  parseJSONOrFile,
  parseCookieJar,
  parseHeaders,
  parseBlockedHosts,
  validateExpiresAt,
  testOptions
}
