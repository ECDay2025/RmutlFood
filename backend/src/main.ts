import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });
  app.setGlobalPrefix('api'); // 👈 Optional: All endpoints will be /api/...
  await app.listen(process.env.PORT ?? 3001); // 👈 Changed to 3001
}
bootstrap();
