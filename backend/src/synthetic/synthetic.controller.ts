import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import { SyntheticService } from './synthetic.service';

@Controller('synthetic')
export class SyntheticController {

  constructor(
    private readonly syntheticService: SyntheticService,
  ) {}

  @Post('run')
  run(
    @Body() body: {
      storeId: string
      phone?: string
    }
  ) {
    return this.syntheticService.run(body)
  }

  @Post('confirm')
  confirm(
    @Body() body: {
      orderId: string
      driverId: string
      deliveryCode: string
    }
  ) {
    return this.syntheticService.confirm(body)
  }
}
