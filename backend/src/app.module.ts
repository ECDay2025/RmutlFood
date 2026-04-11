import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FirebaseModule } from './firebase/firebase.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { CustomerModule } from './customer/customer.module';
import { VendorModule } from './vendor/vendor.module';

@Module({
  imports: [FirebaseModule, AuthModule, AdminModule, CustomerModule, VendorModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
