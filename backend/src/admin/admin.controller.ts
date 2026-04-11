import { Body, Controller, Get, Param, Patch, Post, Put, Delete, Query } from '@nestjs/common';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  async getStats() {
    return this.adminService.getStats();
  }

  @Get('users')
  async getUsers() {
    return this.adminService.getUsers();
  }

  @Patch('users/:id/status')
  async updateUserStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.adminService.updateUserStatus(id, status);
  }

  @Post('users')
  async createUser(@Body() userData: any) {
    return this.adminService.createUser(userData);
  }

  @Put('users/:id')
  async updateUser(@Param('id') id: string, @Body() updateData: any) {
    return this.adminService.updateUser(id, updateData);
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }

  // Payments
  @Get('payments')
  async getPayments() {
    return this.adminService.getPayments();
  }

  @Patch('payments/:id/status')
  async updatePaymentStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.adminService.updatePaymentStatus(id, status);
  }

  // Complaints
  @Get('complaints')
  async getComplaints() {
    return this.adminService.getComplaints();
  }

  @Patch('complaints/:id/status')
  async updateComplaintStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.adminService.updateComplaintStatus(id, status);
  }

  // Notifications
  @Get('notifications')
  async getNotifications(@Query('email') email: string) {
    return this.adminService.getVendorNotifications(email);
  }

  @Patch('notifications/read')
  async markNotificationsRead(@Body('email') email: string) {
    return this.adminService.markVendorNotificationsAsRead(email);
  }
}
