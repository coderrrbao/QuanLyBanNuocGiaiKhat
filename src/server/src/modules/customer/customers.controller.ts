import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { PhoneParamsDto } from '../../common/dto/phone-params.dto.js';
import { CreateCustomerDto, PosCustomerLookupDto, UpdateCustomerDto } from './customer.dto.js';
import { Customer } from './customer.js';

@Controller('customer')
@Authorize('ADMIN')
export class CustomersController {
  constructor(private readonly customer: Customer) {}

  @Post('pos-lookup')
  @Authorize('ADMIN', 'STAFF')
  posLookup(@Body() body: PosCustomerLookupDto) {
    return this.customer.getByPhone(body.phoneNumber);
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.customer.getById(id);
  }

  @Get(':phone')
  @Authorize('ADMIN', 'STAFF')
  findByPhone(@Param() params: PhoneParamsDto) {
    return this.customer.getByPhone(params.phone);
  }

  @Post()
  create(@Body() body: CreateCustomerDto) {
    return this.customer.create(body);
  }

  @Put(':phone')
  updateByPhone(@Param() params: PhoneParamsDto, @Body() body: UpdateCustomerDto) {
    return this.customer.updateByPhone(params.phone, body);
  }

  @Get()
  @Authorize('ADMIN')
  findAll() {
    return this.customer.findAll();
  }

  @Delete(':phone')
  @Authorize('ADMIN')
  deleteByPhone(@Param() params: PhoneParamsDto) {
    return this.customer.deleteByPhone(params.phone);
  }
}
