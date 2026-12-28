import { Injectable, NotFoundException } from '@nestjs/common'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'

const PARTY_FIELDS = { id: true, dealerCode: true, businessName: true }

@Injectable()
export class PartiesService {
  constructor(private readonly db: PrismaService) {}

  async list(user: AuthenticatedUser) {
    const where = await this.scope(user)
    return this.db.party.findMany({
      where,
      select: PARTY_FIELDS,
      orderBy: { dealerCode: 'asc' },
    })
  }

  async get(user: AuthenticatedUser, id: string) {
    const party = await this.db.party.findFirst({
      where: { ...(await this.scope(user)), id },
      select: PARTY_FIELDS,
    })
    if (!party) throw new NotFoundException('Party not found.')
    return party
  }

  private async scope(user: AuthenticatedUser) {
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
      return { companyId: user.companyId }
    }
    const assigned = await this.db.userCustomerAssignment.findMany({
      where: { companyId: user.companyId, userId: user.id },
      select: { partyId: true },
    })
    const assignedIds = assigned.map(({ partyId }) => partyId)
    const teamIds = user.role === 'SALES_MANAGER'
      ? (await this.db.user.findMany({
          where: { companyId: user.companyId, reportingManagerId: user.id, active: true },
          select: { id: true },
        })).map(({ id }) => id)
      : []
    const assignees = [user.id, ...teamIds]
    return {
      companyId: user.companyId,
      OR: [
        ...(assignedIds.length ? [{ id: { in: assignedIds } }] : []),
        { assignedTo: { in: assignees } },
      ],
    }
  }
}
