import 'dotenv/config';

import helmet from 'helmet'

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap() {

  const app = await NestFactory.create(
    AppModule,
  );

  app.enableCors({

    origin: [

      'http://localhost:5173',

      'http://localhost:5174',

      'http://localhost:5175',

      'http://192.168.1.86:5173',

      'http://192.168.1.86:5174',

      'http://192.168.1.86:5175',

      'http://192.168.1.86:5177',
    ],

    methods: [

      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    credentials: true,
  })

  app.use(

    helmet({

      contentSecurityPolicy: false,
    }),
  )

  await app.listen(
    process.env.PORT ?? 3000,
    '0.0.0.0',
  );
}

bootstrap();
