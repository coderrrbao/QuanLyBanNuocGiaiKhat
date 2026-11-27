import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { PhoneParamsDto } from '../../common/dto/phone-params.dto.js';
import { CreateCustomerDto, PosCustomerLookupDto, UpdateCustomerDto } from './customer.dto.js';
import { CustomerService } from './customer.service.js';

@Controller('customer')
@Authorize('ADMIN')
export class CustomersController {
  constructor(private readonly customerService: CustomerService) {}

  @Post('pos-lookup')
  @Authorize('ADMIN', 'STAFF')
  posLookup(@Body() body: PosCustomerLookupDto) {
    return this.customerService.findOne(body.phoneNumber);
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.customerService.getById(id);
  }

  @Get(':phone')
  @Authorize('ADMIN', 'STAFF')
  findByPhone(@Param() params: PhoneParamsDto) {
    return this.customerService.findOne(params.phone);
  }

  @Post()
  create(@Body() body: CreateCustomerDto) {
    return this.customerService.create(body);
  }

  @Put(':phone')
  updateByPhone(@Param() params: PhoneParamsDto, @Body() body: UpdateCustomerDto) {
    return this.customerService.update(params.phone, body);
  }

  @Get()
  @Authorize('ADMIN')
  findAll() {
    return this.customerService.findAll();
  }

  @Delete(':phone')
  @Authorize('ADMIN')
  deleteByPhone(@Param() params: PhoneParamsDto) {
    return this.customerService.delete(params.phone);
  }
}
