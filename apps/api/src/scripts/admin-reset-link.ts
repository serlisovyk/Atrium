import { AppModule } from '@app/module'
import { AdminAccountsService } from '@modules/admin'
import { runConsoleScript } from '@shared/utils'

void runConsoleScript(AppModule, ['error'], (context) => {
  const [, , email] = process.argv

  const adminAccountsService = context.get(AdminAccountsService, {
    strict: false,
  })

  return adminAccountsService.createConsoleResetUrl(email)
})
