import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { FirebaseService } from './firebase/firebase.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly firebaseService: FirebaseService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('test-firebase')
  async testFirebase() {
    try {
      const db = this.firebaseService.getFirestore();
      const collections = await db.listCollections();
      return {
        status: 'success',
        message: 'Connected to Firebase Admin SDK',
        collectionsCount: collections.length,
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message,
      };
    }
  }
}
