import { Controller, Post, Param, Body, Get, Query, UseInterceptors, UploadedFile, UploadedFiles, Delete, UseGuards, Res } from '@nestjs/common';
import { FileInterceptor, FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { LoadGateway } from 'src/crm/load/load.gateway';
import { UserService } from 'src/user/user.service';
import { TelegramService } from 'src/telegram/telegram.service';
import { MailingService } from './mailing.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { IctAdminGuard } from 'src/libs/common/guards/ict-admin.guard';

// Раніше контролер був відкритий без авторизації (block/notification/mailing/
// telegram-broadcast). Тепер — лише для авторизованих адмінів ICT.
@UseGuards(AuthGuard, IctAdminGuard)
@Controller()
export class AdminController {
  constructor(
    private readonly usersService: UserService,
    private readonly loadGateway: LoadGateway,
    private readonly telegramService: TelegramService,
    private readonly mailingService: MailingService,
  ) { }

  @Post('block/:id')
  async blockUser(@Param('id') id: string) {
    const userId = Number(id);
    await this.usersService.blockUser(userId);
    return { status: 'ok', message: `User ${userId} blocked` };
  }

  @Post('notification')
  async sendNotification(@Body() body: { message: string, type: 'warning' | 'advice' | 'request' }) {
    this.loadGateway.sendAdminNotification(body);
    return { status: 'ok', message: 'Notification sent to all managers' };
  }

  @Get('telegram-stats')
  async getTelegramStats() {
    return this.telegramService.getSubscriberStats();
  }

  @Post('telegram-broadcast')
  async broadcastTelegram(@Body() body: { 
    message: string, 
    filter?: { companyIds?: number[], onlyICT?: boolean } 
  }) {
    return this.telegramService.broadcastMessage(body);
  }

  @Get('telegram-users')
  async getTelegramUsers() {
    return this.telegramService.getTelegramUsers();
  }

  // --- EMAIL BROADCAST (MAILING) ENDPOINTS ---

  @Post('mailing/create')
  @UseInterceptors(FileInterceptor('file'))
  async createMailing(
    @Body('item_name') itemName: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.mailingService.createMailing(itemName, file?.buffer);
  }

  @Get('mailing/list')
  async getMailingsList(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? Number(page) : 1;
    const limitNum = limit ? Number(limit) : 10;
    return this.mailingService.getMailingsList(pageNum, limitNum, search || '');
  }

  @Get('mailing/:id')
  async getMailingDetails(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? Number(page) : 1;
    const limitNum = limit ? Number(limit) : 50;
    return this.mailingService.getMailingDetails(Number(id), pageNum, limitNum, search || '');
  }

  // files — звичайні вкладення; inlineImages — фото всередині листа
  // (ім'я файлу = <cid>.<ext>, у HTML на нього посилається src="cid:<cid>").
  @Post('mailing/:id/start')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'files', maxCount: 20 },
      { name: 'inlineImages', maxCount: 30 },
    ]),
  )
  async startMailing(
    @Param('id') id: string,
    @Body('emailTitle') emailTitle: string,
    @Body('emailContent') emailContent: string,
    @Body('templateId') templateId: string,
    @UploadedFiles()
    uploads?: {
      files?: Express.Multer.File[];
      inlineImages?: Express.Multer.File[];
    },
  ) {
    return this.mailingService.startMailing(
      Number(id),
      emailTitle,
      emailContent,
      templateId,
      uploads?.files,
      uploads?.inlineImages,
    );
  }

  // Тестовий лист на одну адресу (статус розсилки не змінюється)
  @Post('mailing/:id/test')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'files', maxCount: 20 },
      { name: 'inlineImages', maxCount: 30 },
    ]),
  )
  async sendTestMailing(
    @Param('id') id: string,
    @Body('testEmail') testEmail: string,
    @Body('emailTitle') emailTitle: string,
    @Body('emailContent') emailContent: string,
    @Body('templateId') templateId: string,
    @UploadedFiles()
    uploads?: {
      files?: Express.Multer.File[];
      inlineImages?: Express.Multer.File[];
    },
  ) {
    return this.mailingService.sendTestEmail(
      Number(id),
      testEmail,
      emailTitle,
      emailContent,
      templateId,
      uploads?.files,
      uploads?.inlineImages,
    );
  }

  // Фото листа для показу в редакторі адмінки
  @Get('mailing/:id/inline/:cid')
  async getMailingInlineImage(
    @Param('id') id: string,
    @Param('cid') cid: string,
    @Res() res: Response,
  ) {
    const filePath = this.mailingService.getInlineImagePath(Number(id), cid);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.sendFile(filePath);
  }

  @Post('mailing/:id/pause')
  async pauseMailing(@Param('id') id: string) {
    return this.mailingService.pauseMailing(Number(id));
  }

  @Delete('mailing/:id')
  async deleteMailing(@Param('id') id: string) {
    return this.mailingService.deleteMailing(Number(id));
  }

  @Post('mailing/bulk-delete')
  async deleteMailingsBulk(@Body('ids') ids: number[]) {
    return this.mailingService.deleteMailingsBulk(ids);
  }

  @Post('mailing/:id/upload-addresses')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAddresses(
    @Param('id') id: string,
    @Body('mode') mode: 'append' | 'replace',
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.mailingService.uploadAddressesFromExcel(Number(id), file?.buffer, mode);
  }

  @Post('mailing/:id/address')
  async addMailingAddress(
    @Param('id') id: string,
    @Body('email') email: string,
  ) {
    return this.mailingService.addAddress(Number(id), email);
  }

  @Delete('mailing/:id/address/:addressId')
  async removeMailingAddress(
    @Param('id') id: string,
    @Param('addressId') addressId: string,
  ) {
    return this.mailingService.removeAddress(Number(id), Number(addressId));
  }
}
