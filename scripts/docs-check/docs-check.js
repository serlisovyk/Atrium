import { checkDocs } from './docs-check.runner.js'

const printIssue = ({ level, file, line, message }) => {
  console.log(`${level}: ${file}:${line}: ${message}`)
}

function run() {
  try {
    const issues = checkDocs(process.cwd())
    const errorCount = issues.filter(({ level }) => level === 'error').length
    const warningCount = issues.length - errorCount

    issues.forEach(printIssue)
    console.log(`docs:check: ${errorCount} error(s), ${warningCount} warning(s)`)

    process.exitCode = errorCount > 0 ? 1 : 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    console.error(message)
    process.exitCode = 1
  }
}

run()
