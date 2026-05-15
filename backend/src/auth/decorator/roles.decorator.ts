import { SetMetadata } from '@nestjs/common'

import { UserRole } from '@prisma/client'

import { ROLES_KEY } from '../guard/roles.guard'

export const Roles =
  (...roles: UserRole[]) =>
    SetMetadata(ROLES_KEY, roles)
