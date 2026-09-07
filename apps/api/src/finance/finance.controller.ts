import { Controller, Get, Post, Param, Body, BadRequestException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { CreateExpenseSchema, CreateIncomeSchema, CloseTripFinanciallySchema } from './dto/finance.dto';
import { ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';

@ApiTags('finance')
@ApiBearerAuth('managementToken')
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('categories')
  @ApiOperation({ summary: 'List expense categories' })
  @ApiResponse({ status: 200, description: 'List of categories' })
  async getCategories() {
    return this.financeService.getCategories();
  }

  @Post('expenses')
  @ApiOperation({ summary: 'Register an expense for a trip' })
  @ApiResponse({ status: 201, description: 'Expense created' })
  async createExpense(@Body() body: unknown) {
    try {
      const dto = CreateExpenseSchema.parse(body);
      // TODO: obtener userId del token JWT
      return this.financeService.createExpense(dto, 1n);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      }
      throw error;
    }
  }

  @Post('incomes')
  @ApiOperation({ summary: 'Register an income for a trip' })
  @ApiResponse({ status: 201, description: 'Income created' })
  async createIncome(@Body() body: unknown) {
    try {
      const dto = CreateIncomeSchema.parse(body);
      // TODO: obtener userId del token JWT
      return this.financeService.createIncome(dto, 1n);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      }
      throw error;
    }
  }

  @Get('trips/:id')
  @ApiOperation({ summary: 'Get financial summary for a trip' })
  @ApiResponse({ status: 200, description: 'Financial summary' })
  async getTripFinancials(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.financeService.getTripFinancials(id);
  }

  @Post('trips/:id/close')
  @ApiOperation({ summary: 'Close a trip financially' })
  @ApiResponse({ status: 201, description: 'Trip closed financially' })
  async closeTrip(@Param('id', ParseBigIntIdPipe) id: bigint, @Body() body: unknown) {
    try {
      const dto = CloseTripFinanciallySchema.parse(body);
      // TODO: obtener userId del token JWT
      return this.financeService.closeTripFinancially(id, dto, 1n);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      }
      throw error;
    }
  }

  @Post('trips/:id/reopen')
  @ApiOperation({ summary: 'Reopen a financially closed trip' })
  @ApiResponse({ status: 201, description: 'Trip reopened' })
  async reopenTrip(@Param('id', ParseBigIntIdPipe) id: bigint, @Body('motivo') motivo: string) {
    // TODO: obtener userId del token JWT
    return this.financeService.reopenTrip(id, motivo, 1n);
  }
}
