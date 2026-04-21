import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateLoanPolicyDto, UpdateLoanPolicyDto } from './dto/loan-policy.dto';
import { LoanPoliciesService } from './loan-policies.service';

@Controller('loan-policies')
export class LoanPoliciesController {
  constructor(private readonly loanPoliciesService: LoanPoliciesService) {}

  @Post()
  create(@Body() dto: CreateLoanPolicyDto) {
    return this.loanPoliciesService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.loanPoliciesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.loanPoliciesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLoanPolicyDto) {
    return this.loanPoliciesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.loanPoliciesService.remove(id);
  }
}
