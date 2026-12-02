import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Session,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TenderService } from './tender.service';
import { Authorization } from 'src/auth/decorators/auth.decorator';
import { Public } from 'src/auth/decorators/public.decorator';
// import { TenderSaveDto } from './interfaces/tender-save.interface';

@Authorization()
@Controller('tender')
export class TenderController {
  constructor(private readonly tenderService: TenderService) { }

  // Публічні лічильники для головної сторінки (без авторизації).
  @Public()
  @Get('public-stats')
  getPublicStats() {
    return this.tenderService.getPublicStats();
  }

  // Тендер CRM
  @Get('list')
  getList(@Query() query: any) {
    return this.tenderService.getList(query);
  }
  @Post('set-status')
  tenderSetStatus(@Body() dto: any) {

    return this.tenderService.tenderSetStatus(dto);
  }
  @Get('customer-stats')
  getCustomerStats(@Query('name') name: string) {
    return this.tenderService.getCustomerStats(name);
  }
  @Get('customer-tenders')
  getCustomerTenderDetails(
    @Query('companyId') companyId: string,
    @Query('page') page?: string,
    @Query('perPage') perPage?: string,
  ) {
    return this.tenderService.getCustomerTenderDetails(
      Number(companyId),
      Number(page) || 1,
      Number(perPage) || 10,
    );
  }

  // DASHBOARD
  @Get('client-list')
  getClientsList(@Query() query: any) {
    return this.tenderService.getClientList(query);
  }
  @Get('client-list-form-data')
  getClientsListFormData(@Query() query: any) {
    return this.tenderService.getClientListFormData(query);
  }
  @Get('list-form-data')
  getListFormData(@Query() query: any) {
    return this.tenderService.getListFormData(query);
  }
  @Post('save')
  @UseInterceptors(FilesInterceptor('files'))
  async save(
    @Body() body: { dto?: string;[key: string]: any },
    @UploadedFiles() files: Express.Multer.File[],
    @Session() session: any,
  ) {
    /**
     * Reverting to any temporarily as requested.
     */
    const processedDto: any =
      typeof body.dto === 'string' ? JSON.parse(body.dto) : body.dto || body;

    const companyId = session?.id_company || null;
    return this.tenderService.save(processedDto, files, companyId);
  }

  // Тендер CRM

  @Post('set-rate')
  tenderSetRate(@Body() dto: any) {
    return this.tenderService.tenderSetRate(dto);
  }
  @Post('set-winner')
  tenderSetWinner(@Body() dto: any) {

    return this.tenderService.tenderSetWinner(dto);
  }
  @Post('cancel-rate')
  tenderRateCancel(@Body() dto: any) {
    return this.tenderService.tenderRateCancel(dto);
  }
  @Post('del-winner')
  tenderDelWinner(@Body() dto: any) {
    return this.tenderService.tenderDelWinner(dto);
  }
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.tenderService.getOneList(id);
  }

  @Post(':id/notify')
  sendCustomNotification(@Param('id') id: string, @Body() body: any) {
    return this.tenderService.sendCustomNotification(body);
  }

  @Post('set-agree')
  tenderSetAgree(@Body() dto: any) {
    return this.tenderService.tenderSetAgree(dto);
  }

  @Post('prolongation')
  tenderProlongation(@Body() dto: any) {
    return this.tenderService.tenderProlongation(dto);
  }

  @Post('car-add')
  tenderCarAdd(@Body() dto: any) {
    return this.tenderService.tenderCarChange('add', dto);
  }

  @Post('car-cancel')
  tenderCarCancel(@Body() dto: any) {
    return this.tenderService.tenderCarChange('cancel', dto);
  }

  @Post(':id/notify-results')
  sendResultNotification(@Param('id') id: string) {
    return this.tenderService.sendResultNotification(id);
  }
}
