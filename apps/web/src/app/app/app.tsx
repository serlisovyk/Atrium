import { HealthStatus } from '@features/health'
import styles from './app.module.css'

export function App() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Atrium</h1>
      <HealthStatus />
    </main>
  )
}
