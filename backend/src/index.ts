import 'reflect-metadata';
import * as express from 'express';
import * as functions from 'firebase-functions/v1';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';

const server = express();
let isInitialized = false;
let bootstrapPromise: Promise<void> | null = null;

async function bootstrap() {
  if (isInitialized) {
    return;
  }

  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const app = await NestFactory.create(
        AppModule,
        new ExpressAdapter(server),
      );

      app.enableCors({
        origin: true,
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        credentials: true,
      });
      app.setGlobalPrefix('api');
      await app.init();
      isInitialized = true;
    })();
  }

  await bootstrapPromise;
}

export const backend = functions
  .region('asia-southeast1')
  .https.onRequest(async (req, res) => {
    await bootstrap();
    return server(req, res);
  });
