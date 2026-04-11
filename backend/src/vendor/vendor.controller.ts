import { Controller, Get, Post, Put, Delete, Body, Param, Patch, Query } from '@nestjs/common';
import { VendorService } from './vendor.service';

@Controller('vendor')
export class VendorController {
  constructor(private readonly vendorService: VendorService) {}

  @Get('profile')
  async getProfile(@Query('email') email: string) {
    return this.vendorService.getProfileByEmail(email);
  }

  @Get('reports/:sellerId')
  async getReportStats(@Param('sellerId') sellerId: string) {
    return this.vendorService.getReportStats(sellerId);
  }

  @Put('profile')
  async updateProfile(@Body() data: any) {
    const { email, ...profileData } = data;
    return this.vendorService.updateProfile(email, profileData);
  }

  @Get('menus/:sellerId')
  async getMenus(@Param('sellerId') sellerId: string) {
    return this.vendorService.getMenus(sellerId);
  }

  @Post('menus')
  async createMenu(@Body() data: any) {
    const { sellerId, ...menuData } = data;
    return this.vendorService.createMenu(sellerId, menuData);
  }

  @Put('menus/:id')
  async updateMenu(@Param('id') id: string, @Body() data: any) {
    return this.vendorService.updateMenu(id, data);
  }

  @Delete('menus/:id')
  async deleteMenu(@Param('id') id: string) {
    return this.vendorService.deleteMenu(id);
  }

  // --- Order Management ---

  @Get('orders/:sellerId')
  async getOrders(@Param('sellerId') sellerId: string) {
    return this.vendorService.getOrders(sellerId);
  }

  @Patch('orders/:id/status')
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() body: { status: string; cancellationReason?: string },
  ) {
    return this.vendorService.updateOrderStatus(id, body.status, body.cancellationReason);
  }

  // Action specific for payment verification
  @Patch('orders/:id/verify-payment')
  async verifyPayment(@Param('id') id: string) {
    return this.vendorService.updateOrderStatus(id, 'preparing');
  }
}
