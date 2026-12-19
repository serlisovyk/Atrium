import { AppModule } from '@app/module'
import { createAdminResetUrl } from '@modules/admin'
import { runConsoleScript } from '@shared/utils'

void runConsoleScript(AppModule, ['error'], (context) => {
  const [, , email] = process.argv

  return createAdminResetUrl(context, email)
})
