import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateBranchDto, UpdateBranchDto } from './branch.dto.js';
import { Branch } from './branch.js';
import { BranchProductPrice } from './branch-product-price.js';
import {
  CreateBranchProductPriceDto,
  UpdateBranchProductPriceDto,
} from './branch-product-price.dto.js';

@Controller('branch')
@Authorize('ADMIN')
export class BranchesController {
  constructor(
    private readonly branch: Branch,
    private readonly branchProductPrice: BranchProductPrice,
  ) {}

  @Get()
  @Authorize('ADMIN')
  findAll() {
    return this.branch.findAll();
  }

  @Get('id/:id')
  @Authorize('ADMIN')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.branch.getById(id);
  }

  @Get(':code')
  @Authorize('ADMIN')
  findByCode(@Param() params: CodeParamsDto) {
    return this.branch.getByCode(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateBranchDto) {
    return this.branch.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateBranchDto) {
    return this.branch.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.branch.delete(params.code);
  }

  @Get('resources/product-prices')
  findBranchProductPrices() {
    return this.branchProductPrice.findAll();
  }

  @Get('resources/product-prices/:id')
  getBranchProductPrice(@Param('id', ParseIntPipe) id: number) {
    return this.branchProductPrice.getById(id);
  }

  @Post('resources/product-prices')
  createBranchProductPrice(@Body() input: CreateBranchProductPriceDto) {
    return this.branchProductPrice.create(input);
  }

  @Patch('resources/product-prices/:id')
  updateBranchProductPrice(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateBranchProductPriceDto,
  ) {
    return this.branchProductPrice.update(id, input);
  }

  @Delete('resources/product-prices/:id')
  deleteBranchProductPrice(@Param('id', ParseIntPipe) id: number) {
    return this.branchProductPrice.delete(id);
  }
}
