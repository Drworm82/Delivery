import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { TicketsService } from './tickets.service';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';

@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  create(
    @Request() req,
    @Body() dto: { subject: string; description: string; category: string },
  ) {
    return this.ticketsService.create(req.user.id, req.user.storeId, dto);
  }

  @Get()
  findAll(@Request() req) {
    return this.ticketsService.findAll(req.user.role, req.user.storeId);
  }

  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  getStats() {
    return this.ticketsService.getStats();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.ticketsService.findOne(id, req.user.role, req.user.storeId);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  updateStatus(@Param('id') id: string, @Body('status') status: any) {
    return this.ticketsService.updateStatus(id, status);
  }

  @Post(':id/notes')
  addNote(
    @Param('id') ticketId: string,
    @Request() req,
    @Body('content') content: string,
  ) {
    return this.ticketsService.addNote(ticketId, req.user.id, content);
  }
}
