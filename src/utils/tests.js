const oneYearFromNow = () => new Date(Date.now() + 31556952000).toISOString()

const delay = time => new Promise(resolve => setTimeout(resolve, time))
const waitForResult = async getResult => {
  while (true) {
    await delay(5000)
    const result = await getResult()
    if (['completed', 'errored', 'timeout'].includes(result.status)) {
      return result
    }
  }
}

export { oneYearFromNow, waitForResult }
