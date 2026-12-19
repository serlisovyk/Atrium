import { AppModule } from '@app/module'
import { createAdminResetUrl } from '@modules/identity/admin'
import { runConsoleScript } from '@shared/utils'

void runConsoleScript(AppModule, ['error'], createAdminResetUrl)
