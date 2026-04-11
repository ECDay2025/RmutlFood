import { Controller, Get, Post, Body, Param, Query, Delete, Patch } from '@nestjs/common';
import { CustomerService } from './customer.service';

@Controller('customer')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('vendors')
  async getVendors() {
    return this.customerService.getVendors();
  }

  @Get('vendors/:vid')
  async getVendor(@Param('vid') vid: string) {
    return this.customerService.getVendorById(vid);
  }

  @Get('vendors/:vid/menus')
  async getVendorMenus(@Param('vid') vid: string) {
    return this.customerService.getVendorMenus(vid);
  }

  @Get('menus')
  async getAllMenus() {
    return this.customerService.getAllMenus();
  }

  @Post('orders')
  async createOrder(@Body() orderData: any) {
    return this.customerService.createOrder(orderData);
  }

  @Get('orders')
  async getMyOrders(@Query('email') email: string) {
    return this.customerService.getMyOrders(email);
  }

  @Post('complaints')
  async createComplaint(@Body() complaintData: any) {
    return this.customerService.createComplaint(complaintData);
  }

  @Get('notifications')
  async getNotifications(@Query('email') email: string) {
    return this.customerService.getNotifications(email);
  }

  @Patch('notifications/read')
  async markNotificationsAsRead(@Body() data: { email: string }) {
    return this.customerService.markNotificationsAsRead(data.email);
  }

  @Get('cart')
  async getCart(@Query('email') email: string) {
    return this.customerService.getCart(email);
  }

  @Post('cart')
  async updateCart(@Body() data: { email: string; items: any[] }) {
    return this.customerService.updateCart(data.email, data.items);
  }

  @Delete('cart')
  async clearCart(@Query('email') email: string) {
    return this.customerService.clearCart(email);
  }
}
